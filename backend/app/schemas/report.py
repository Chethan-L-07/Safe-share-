from typing import Optional
from datetime import datetime
from pydantic import BaseModel

class ReportSummary(BaseModel):
    scan_id: str
    filename: str
    scan_date: datetime
    privacy_status: str
    findings_count: int
    critical_findings: int
    high_findings: int
    medium_findings: int
    low_findings: int
    protection_applied: bool
    iterations_run: int
    exposure_matches_found: int
    pdf_report_url: Optional[str] = None
    protected_image_url: Optional[str] = None
