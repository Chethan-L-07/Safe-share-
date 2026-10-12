from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class ConsentRequest(BaseModel):
    decision: str = Field(..., description="SHARE_ORIGINAL, PROTECT_SELECTED, or PROTECT_ALL")
    selected_finding_ids: Optional[List[str]] = Field(default_factory=list, description="IDs to protect if PROTECT_SELECTED")
    custom_findings: Optional[List[Dict[str, Any]]] = Field(default=None, description="User drawn custom redaction boxes")

class ProtectionApplyRequest(BaseModel):
    # Method override per finding or global
    default_method: str = Field(default="ADAPTIVE", description="ADAPTIVE, BLUR, PIXELATE, MASK, CROP")
    default_strength: str = Field(default="HIGH", description="LOW, MEDIUM, HIGH, MAXIMUM")
    custom_regions: Optional[List[Dict[str, Any]]] = None
    finding_overrides: Optional[Dict[str, Dict[str, Any]]] = None

class ProtectionAttemptResponse(BaseModel):
    attempt_id: str
    scan_id: str
    iteration: int
    method: str
    strength: str
    attacks_applied: Optional[List[str]] = None
    residual_count: int
    residual_details: Optional[List[Dict[str, Any]]] = None
    status: str

    class Config:
        from_attributes = True
