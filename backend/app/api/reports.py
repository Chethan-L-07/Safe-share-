from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.scan import Scan
from app.services.workflow_orchestrator import WorkflowOrchestrator
from app.schemas.report import ReportSummary
from app.storage import get_storage_service

router = APIRouter(prefix="/scans", tags=["Reports"])

@router.post("/{scan_id}/generate-report")
def generate_scan_pdf_report(scan_id: str, db: Session = Depends(get_db)):
    orchestrator = WorkflowOrchestrator(db)
    try:
        report_path = orchestrator.generate_pdf_report(scan_id)
        storage = get_storage_service()
        return {
            "scan_id": scan_id,
            "status": "REPORT_GENERATED",
            "pdf_report_url": storage.get_url(report_path)
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF Generation error: {str(e)}")

@router.get("/{scan_id}/report-summary", response_model=ReportSummary)
def get_report_summary(scan_id: str, db: Session = Depends(get_db)):
    scan = db.query(Scan).filter(Scan.scan_id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found.")

    findings = scan.findings
    crit = sum(1 for f in findings if f.risk_level == "CRITICAL")
    high = sum(1 for f in findings if f.risk_level == "HIGH")
    med = sum(1 for f in findings if f.risk_level == "MEDIUM")
    low = sum(1 for f in findings if f.risk_level == "LOW")

    storage = get_storage_service()

    return ReportSummary(
        scan_id=scan.scan_id,
        filename=scan.original_filename,
        scan_date=scan.created_at,
        privacy_status=scan.final_status or scan.status,
        findings_count=len(findings),
        critical_findings=crit,
        high_findings=high,
        medium_findings=med,
        low_findings=low,
        protection_applied=bool(scan.protected_image_path),
        iterations_run=len(scan.protection_attempts),
        exposure_matches_found=len(scan.exposures),
        pdf_report_url=storage.get_url(scan.pdf_report_path) if scan.pdf_report_path else None,
        protected_image_url=storage.get_url(scan.protected_image_path) if scan.protected_image_path else None
    )
