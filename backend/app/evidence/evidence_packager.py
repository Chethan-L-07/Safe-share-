from typing import Dict, Any
from app.evidence.integrity import EvidenceIntegrityHasher
from app.evidence.screenshot_service import ScreenshotService
from app.storage import get_storage_service

class EvidencePackagerService:
    def __init__(self):
        self.screenshot_svc = ScreenshotService()
        self.storage = get_storage_service()

    def package_evidence(
        self,
        exposure_id: str,
        source_url: str,
        domain: str,
        metrics: Dict[str, Any]
    ) -> Dict[str, Any]:
        # 1. Generate / Capture source preview screenshot
        screenshot_bytes = self.screenshot_svc.capture_source_preview(source_url, domain)
        screenshot_path = f"evidence/{exposure_id}_screenshot.png"
        self.storage.save_file(screenshot_bytes, screenshot_path)

        # 2. Build canonical payload for SHA-256 integrity hash
        payload_for_hashing = {
            "exposure_id": exposure_id,
            "source_url": source_url,
            "domain": domain,
            "metrics": metrics,
        }
        evidence_hash = EvidenceIntegrityHasher.calculate_package_hash(payload_for_hashing)

        return {
            "exposure_id": exposure_id,
            "screenshot_path": screenshot_path,
            "metrics": metrics,
            "evidence_hash": evidence_hash
        }
