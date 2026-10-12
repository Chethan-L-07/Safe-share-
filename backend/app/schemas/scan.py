from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.schemas.finding import FindingResponse
from app.schemas.protection import ProtectionAttemptResponse
from app.schemas.exposure import ExposureResponse

class ScanBase(BaseModel):
    original_filename: str
    mime_type: str
    file_size: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None

class ScanCreate(ScanBase):
    pass

class ScanResponse(ScanBase):
    scan_id: str
    user_id: Optional[str] = None
    status: str
    final_status: Optional[str] = None
    consent_decision: Optional[str] = None
    consent_at: Optional[datetime] = None
    risk_score: Optional[str] = None
    meta_info: Optional[Dict[str, Any]] = None
    original_image_url: Optional[str] = None
    protected_image_url: Optional[str] = None
    pdf_report_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    findings: Optional[List[FindingResponse]] = None
    protection_attempts: Optional[List[ProtectionAttemptResponse]] = None
    exposures: Optional[List[ExposureResponse]] = None

    class Config:
        from_attributes = True

class ScanUploadResponse(BaseModel):
    scan_id: str
    original_filename: str
    file_size: int
    width: int
    height: int
    status: str
    original_image_url: str
    message: str
