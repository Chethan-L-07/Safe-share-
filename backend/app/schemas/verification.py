from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class AttackStepResult(BaseModel):
    attack_name: str
    description: str
    residual_detected: bool
    details: Optional[str] = None

class VerificationResult(BaseModel):
    scan_id: str
    total_iterations: int
    initial_sensitive_regions: int
    residual_sensitive_regions: int
    status: str  # PRIVACY_VERIFIED or VERIFICATION_INCOMPLETE
    attack_steps: List[AttackStepResult]
    protected_image_url: Optional[str] = None
