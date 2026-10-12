from typing import Dict, Any, Optional
from pydantic import BaseModel, Field

class BoundingBox(BaseModel):
    x: float = Field(..., description="Top-left X coordinate or percentage")
    y: float = Field(..., description="Top-left Y coordinate or percentage")
    width: float = Field(..., description="Box width")
    height: float = Field(..., description="Box height")

class FindingBase(BaseModel):
    category: str
    sub_category: Optional[str] = None
    confidence: float
    risk_level: str  # LOW, MEDIUM, HIGH, CRITICAL
    bbox: Dict[str, Any]
    ocr_text_reference: Optional[str] = None
    explanation: str
    recommended_action: str
    selected_for_protection: bool = True
    applied_protection_method: Optional[str] = None

class FindingCreate(FindingBase):
    scan_id: str

class FindingUpdate(BaseModel):
    selected_for_protection: Optional[bool] = None
    applied_protection_method: Optional[str] = None

class FindingResponse(FindingBase):
    finding_id: str
    scan_id: str

    class Config:
        from_attributes = True
