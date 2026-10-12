from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.workflow_orchestrator import WorkflowOrchestrator
from app.schemas.protection import ConsentRequest
from app.schemas.scan import ScanResponse
from app.storage import get_storage_service

router = APIRouter(prefix="/scans", tags=["Consent"])

@router.post("/{scan_id}/consent", response_model=ScanResponse)
def submit_user_consent(
    scan_id: str,
    consent: ConsentRequest,
    db: Session = Depends(get_db)
):
    orchestrator = WorkflowOrchestrator(db)
    try:
        scan = orchestrator.record_consent(
            scan_id=scan_id,
            decision=consent.decision,
            selected_finding_ids=consent.selected_finding_ids,
            custom_findings=consent.custom_findings
        )
        storage = get_storage_service()
        resp = ScanResponse.from_orm(scan)
        resp.original_image_url = storage.get_url(scan.original_image_path)
        if scan.protected_image_path:
            resp.protected_image_url = storage.get_url(scan.protected_image_path)
        if scan.pdf_report_path:
            resp.pdf_report_url = storage.get_url(scan.pdf_report_path)
        return resp
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
