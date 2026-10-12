from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.evidence import Evidence
from app.schemas.evidence import EvidenceResponse
from app.storage import get_storage_service

router = APIRouter(prefix="/exposures", tags=["Evidence"])

@router.get("/{exposure_id}/evidence", response_model=EvidenceResponse)
def get_exposure_evidence(exposure_id: str, db: Session = Depends(get_db)):
    ev = db.query(Evidence).filter(Evidence.exposure_id == exposure_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence package not found for this exposure.")
    
    storage = get_storage_service()
    resp = EvidenceResponse.from_orm(ev)
    if ev.screenshot_path:
        resp.screenshot_url = storage.get_url(ev.screenshot_path)
    return resp
