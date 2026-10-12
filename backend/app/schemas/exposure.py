from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field
from app.schemas.evidence import EvidenceResponse

class ExposureBase(BaseModel):
    source_url: str
    domain: str
    direct_image_url: Optional[str] = None
    similarity_score: float
    ocr_similarity: Optional[float] = None
    visual_embedding_similarity: Optional[float] = None
    perceptual_hash_distance: Optional[float] = None
    match_classification: str  # HIGH_CONFIDENCE, PROBABLE, POSSIBLE
    exposed_categories: Optional[List[str]] = None
    status: str = "DETECTED"

class ExposureResponse(ExposureBase):
    exposure_id: str
    scan_id: str
    first_detected_at: datetime
    last_checked_at: datetime
    evidence: Optional[EvidenceResponse] = None

    class Config:
        from_attributes = True

class RemovalRequestCreate(BaseModel):
    template_type: str = Field(..., description="GDPR_ARTICLE_17, CCPA_DELETION, IT_ACT_INDIA, DMCA_TAKEDOWN, GENERAL_PRIVACY_REQUEST")
    recipient_email: Optional[str] = None
    notes: Optional[str] = None

class RemovalRequestResponse(BaseModel):
    request_id: str
    exposure_id: str
    template_type: str
    recipient_email: Optional[str] = None
    subject: str
    body_text: str
    status: str
    submitted_at: Optional[datetime] = None
    last_checked_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class RemovalRequestUpdate(BaseModel):
    subject: Optional[str] = None
    body_text: Optional[str] = None
    recipient_email: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
