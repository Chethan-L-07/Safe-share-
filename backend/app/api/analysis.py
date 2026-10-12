from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.services.workflow_orchestrator import WorkflowOrchestrator
from app.schemas.finding import FindingResponse

router = APIRouter(prefix="/scans", tags=["AI Analysis"])

@router.post("/{scan_id}/analyze", response_model=List[FindingResponse])
def analyze_scan_image(scan_id: str, db: Session = Depends(get_db)):
    orchestrator = WorkflowOrchestrator(db)
    try:
        findings = orchestrator.run_ai_analysis(scan_id)
        return [FindingResponse.from_orm(f) for f in findings]
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Analysis error: {str(e)}")

@router.get("/{scan_id}/findings", response_model=List[FindingResponse])
def get_scan_findings(scan_id: str, db: Session = Depends(get_db)):
    from app.models.finding import Finding
    findings = db.query(Finding).filter(Finding.scan_id == scan_id).all()
    return [FindingResponse.from_orm(f) for f in findings]
