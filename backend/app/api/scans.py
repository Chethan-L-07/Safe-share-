from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Response
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.services.scan_service import ScanService
from app.schemas.scan import ScanResponse, ScanUploadResponse
from app.storage import get_storage_service

router = APIRouter(prefix="/scans", tags=["Scans"])

@router.post("", response_model=ScanUploadResponse)
async def upload_image_and_create_scan(
    file: UploadFile = File(...),
    user_id: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid image (JPEG, PNG, WebP).")
    
    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded image is empty.")
    
    scan_svc = ScanService(db)
    scan = scan_svc.create_scan_from_upload(
        file_bytes=file_bytes,
        filename=file.filename or "upload.png",
        mime_type=file.content_type,
        user_id=user_id
    )

    storage = get_storage_service()
    orig_url = storage.get_url(scan.original_image_path)

    return ScanUploadResponse(
        scan_id=scan.scan_id,
        original_filename=scan.original_filename,
        file_size=scan.file_size or len(file_bytes),
        width=scan.width or 0,
        height=scan.height or 0,
        status=scan.status,
        original_image_url=orig_url,
        message="Image successfully uploaded and scan initialized."
    )

@router.post("/sample/{sample_type}", response_model=ScanUploadResponse)
def load_sample_document(sample_type: str, db: Session = Depends(get_db)):
    from app.evaluation.dataset_generator import SyntheticPIIDatasetGenerator
    gen = SyntheticPIIDatasetGenerator(output_dir="./storage/sample_docs")
    if sample_type in ["national_id", "aadhaar"]:
        rec = gen.create_national_id_card("sample_national_id", add_noise=False)
        filename = "Sample_National_ID.png"
    elif sample_type in ["bus_pass", "student_pass"]:
        rec = gen.create_bus_pass_application("sample_bus_pass", add_noise=False)
        filename = "Sample_Bus_Pass_Application.png"
    elif sample_type in ["pan_card", "tax"]:
        rec = gen.create_tax_pan_card("sample_pan_card", add_noise=False)
        filename = "Sample_Tax_PAN_Card.png"
    else:
        rec = gen.create_academic_admission_form("sample_admission", add_noise=False)
        filename = "Sample_Academic_Admission.png"

    with open(rec["image_path"], "rb") as f:
        file_bytes = f.read()

    scan_svc = ScanService(db)
    scan = scan_svc.create_scan_from_upload(
        file_bytes=file_bytes,
        filename=filename,
        mime_type="image/png"
    )
    storage = get_storage_service()
    orig_url = storage.get_url(scan.original_image_path)

    return ScanUploadResponse(
        scan_id=scan.scan_id,
        original_filename=scan.original_filename,
        file_size=scan.file_size or len(file_bytes),
        width=scan.width or 0,
        height=scan.height or 0,
        status=scan.status,
        original_image_url=orig_url,
        message=f"Sample document ({sample_type}) loaded successfully."
    )


@router.get("/{scan_id}", response_model=ScanResponse)
def get_scan_details(scan_id: str, db: Session = Depends(get_db)):
    scan_svc = ScanService(db)
    scan = scan_svc.get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")
    
    storage = get_storage_service()
    resp = ScanResponse.from_orm(scan)
    resp.original_image_url = storage.get_url(scan.original_image_path)
    if scan.protected_image_path:
        resp.protected_image_url = storage.get_url(scan.protected_image_path)
    if scan.pdf_report_path:
        resp.pdf_report_url = storage.get_url(scan.pdf_report_path)

    return resp

@router.get("/{scan_id}/protected-image")
def download_protected_image(scan_id: str, db: Session = Depends(get_db)):
    scan_svc = ScanService(db)
    scan = scan_svc.get_scan(scan_id)
    if not scan or not scan.protected_image_path:
        raise HTTPException(status_code=404, detail="Protected image not available for this scan.")
    
    storage = get_storage_service()
    file_bytes = storage.get_file_bytes(scan.protected_image_path)
    return Response(
        content=file_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f"attachment; filename=Protected_{scan.original_filename}"}
    )

@router.get("/{scan_id}/report")
def download_pdf_report(scan_id: str, db: Session = Depends(get_db)):
    scan_svc = ScanService(db)
    scan = scan_svc.get_scan(scan_id)
    if not scan or not scan.pdf_report_path:
        raise HTTPException(status_code=404, detail="PDF report has not been generated for this scan yet.")
    
    storage = get_storage_service()
    file_bytes = storage.get_file_bytes(scan.pdf_report_path)
    return Response(
        content=file_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=SafeShare_Report_{scan_id}.pdf"}
    )
