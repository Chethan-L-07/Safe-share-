from typing import Dict, Any, Optional
from datetime import datetime
from pydantic import BaseModel

class EvidenceResponse(BaseModel):
    evidence_id: str
    exposure_id: str
    screenshot_url: Optional[str] = None
    matched_image_url: Optional[str] = None
    comparison_diff_url: Optional[str] = None
    metrics: Dict[str, Any]
    evidence_hash: str
    created_at: datetime

    class Config:
        from_attributes = True
