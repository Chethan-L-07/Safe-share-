from datetime import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
import cv2

from app.models.scan import Scan
from app.models.finding import Finding
from app.models.protection_attempt import ProtectionAttempt
from app.models.exposure import Exposure
from app.models.evidence import Evidence
from app.storage import get_storage_service
from app.ai.preprocessor import ImagePreprocessor
from app.ai.yolo_detector import YOLOv8Detector
from app.ai.ocr_service import OCRService
from app.ai.qr_scanner import QRScannerService
from app.ai.vlm_service import VLMService
from app.ai.entity_classifier import EntityClassifier
from app.ai.risk_engine import PrivacyRiskEngine
from app.privacy.reanalysis_loop import ReanalysisLoop
from app.exposure.discovery_service import ExposureDiscoveryService
from app.evidence.evidence_packager import EvidencePackagerService
from app.reports.report_service import ReportService

class WorkflowOrchestrator:
    def __init__(self, db: Session):
        self.db = db
        self.storage = get_storage_service()
        self.yolo_detector = YOLOv8Detector()
        self.ocr_service = OCRService()
        self.qr_scanner = QRScannerService()
        self.vlm_service = VLMService()
        self.entity_classifier = EntityClassifier()
        self.risk_engine = PrivacyRiskEngine()
        self.reanalysis_loop = ReanalysisLoop()
        self.exposure_service = ExposureDiscoveryService()
        self.evidence_packager = EvidencePackagerService()
        self.report_service = ReportService()

    def _get_image_from_scan(self, scan: Scan):
        file_bytes = self.storage.get_file_bytes(scan.original_image_path)
        pil_img = ImagePreprocessor.load_image_from_bytes(file_bytes)
        cv_img = ImagePreprocessor.to_cv2(pil_img)
        return pil_img, cv_img

    def run_ai_analysis(self, scan_id: str) -> List[Finding]:
        scan = self.db.query(Scan).filter(Scan.scan_id == scan_id).first()
        if not scan:
            raise ValueError(f"Scan {scan_id} not found")

        scan.status = "ANALYZING"
        self.db.commit()

        pil_img, cv_img = self._get_image_from_scan(scan)

        # 1. Visual Object Detection (Local YOLOv8)
        visual_detections = self.yolo_detector.detect(cv_img)

        # 2. OCR Text & Sensitive Pattern Extraction (Local Windows Media OCR)
        ocr_texts = self.ocr_service.extract_text(cv_img)
        sensitive_ocr_patterns = self.ocr_service.detect_sensitive_patterns(ocr_texts)

        # 3. QR / Barcode Scanner
        qr_detections = self.qr_scanner.scan_codes(cv_img)

        # 4. Deep Multimodal AI Detection (Google Gemini 3.5 Flash)
        vlm_findings = self.vlm_service.detect_privacy_elements(cv_img)

        # 5. Hybrid Ensemble Fusion & Deduplication
        raw_entities = self.entity_classifier.fuse_and_classify(
            visual_detections=visual_detections,
            ocr_pattern_findings=sensitive_ocr_patterns,
            qr_findings=qr_detections,
            vlm_findings=vlm_findings
        )

        # 5. Risk Assessment
        categories_found = [e.get("category", "") for e in raw_entities]
        classified_findings = []
        
        # Clear any previous findings for re-scans
        self.db.query(Finding).filter(Finding.scan_id == scan_id).delete()

        for entity in raw_entities:
            scored = self.risk_engine.evaluate_finding(entity, categories_found)
            finding = Finding(
                scan_id=scan_id,
                category=scored["category"],
                sub_category=scored.get("sub_category"),
                confidence=scored["confidence"],
                risk_level=scored["risk_level"],
                bbox=scored["bbox"],
                ocr_text_reference=scored.get("ocr_text_reference"),
                explanation=scored["explanation"],
                recommended_action=scored["recommended_action"],
                selected_for_protection=True
            )
            self.db.add(finding)
            classified_findings.append(finding)

        # Update overall scan risk
        overall_risk = self.risk_engine.compute_overall_scan_risk(
            [{"risk_level": f.risk_level} for f in classified_findings]
        )
        scan.risk_score = overall_risk
        scan.status = "FINDINGS_READY"
        self.db.commit()

        return classified_findings

    def record_consent(
        self,
        scan_id: str,
        decision: str,
        selected_finding_ids: Optional[List[str]] = None,
        custom_findings: Optional[List[Dict[str, Any]]] = None
    ) -> Scan:
        import uuid
        scan = self.db.query(Scan).filter(Scan.scan_id == scan_id).first()
        if not scan:
            raise ValueError(f"Scan {scan_id} not found")

        # Persist user drawn custom findings if provided
        if custom_findings:
            for cf in custom_findings:
                cf_id = cf.get("finding_id", str(uuid.uuid4()))
                exists = self.db.query(Finding).filter(Finding.finding_id == cf_id).first()
                if not exists:
                    new_f = Finding(
                        finding_id=cf_id,
                        scan_id=scan_id,
                        category=cf.get("category", "custom_redaction"),
                        sub_category="user_drawn",
                        confidence=1.0,
                        risk_level="HIGH",
                        bbox=cf.get("bbox", {}),
                        explanation="User manually drawn privacy protection region.",
                        recommended_action="STRONG_MASK",
                        selected_for_protection=True
                    )
                    self.db.add(new_f)
            self.db.commit()
            self.db.refresh(scan)

        scan.consent_decision = decision
        scan.consent_at = datetime.utcnow()
        scan.status = "CONSENT_GIVEN"

        # Update selection flags
        if decision == "PROTECT_ALL":
            for f in scan.findings:
                f.selected_for_protection = True
        elif decision == "PROTECT_SELECTED" and selected_finding_ids:
            for f in scan.findings:
                f.selected_for_protection = (f.finding_id in selected_finding_ids)
        elif decision == "SHARE_ORIGINAL":
            for f in scan.findings:
                f.selected_for_protection = False

        self.db.commit()
        self.db.refresh(scan)
        return scan

    def run_protection_and_verification(
        self,
        scan_id: str,
        default_method: str = "ADAPTIVE",
        default_strength: str = "HIGH"
    ) -> Dict[str, Any]:
        scan = self.db.query(Scan).filter(Scan.scan_id == scan_id).first()
        if not scan:
            raise ValueError(f"Scan {scan_id} not found")

        scan.status = "VERIFYING"
        self.db.commit()

        pil_img, cv_img = self._get_image_from_scan(scan)
        
        # Prepare findings dict
        findings_to_protect = [
            {
                "finding_id": f.finding_id,
                "category": f.category,
                "bbox": f.bbox,
                "selected_for_protection": f.selected_for_protection,
                "token_ref": f.ocr_text_reference
            }
            for f in scan.findings if f.selected_for_protection
        ]

        # Execute closed-loop attack & re-analysis loop
        loop_results = self.reanalysis_loop.execute_loop(
            original_image=cv_img,
            findings=findings_to_protect,
            initial_method=default_method,
            initial_strength=default_strength,
            max_iterations=3
        )

        # Save protected image
        protected_cv = loop_results["protected_image"]
        _, buffer = cv2.imencode('.png', protected_cv)
        protected_path = f"protected/{scan_id}_protected.png"
        self.storage.save_file(buffer.tobytes(), protected_path)

        scan.protected_image_path = protected_path
        scan.status = loop_results["final_status"]
        scan.final_status = loop_results["final_status"]

        # Record protection attempts in DB
        self.db.query(ProtectionAttempt).filter(ProtectionAttempt.scan_id == scan_id).delete()
        for attempt in loop_results["attempt_history"]:
            pa = ProtectionAttempt(
                scan_id=scan_id,
                iteration=attempt["iteration"],
                method=attempt["method"],
                strength=attempt["strength"],
                attacks_applied=attempt["attacks_applied"],
                residual_count=attempt["residual_count"],
                status=attempt["status"]
            )
            self.db.add(pa)

        self.db.commit()
        return loop_results

    def run_exposure_search(self, scan_id: str) -> List[Exposure]:
        scan = self.db.query(Scan).filter(Scan.scan_id == scan_id).first()
        if not scan:
            raise ValueError(f"Scan {scan_id} not found")

        scan.status = "EXPOSURE_SEARCHING"
        self.db.commit()

        pil_img, cv_img = self._get_image_from_scan(scan)
        findings_data = [
            {"category": f.category, "ocr_text_reference": f.ocr_text_reference}
            for f in scan.findings
        ]

        # Discover exposures via search adapters & calculate multi-signal match
        discovered = self.exposure_service.discover_exposures(cv_img, findings_data)

        # Clear previous exposures
        self.db.query(Exposure).filter(Exposure.scan_id == scan_id).delete()
        
        exposure_objects = []
        for d in discovered:
            exp = Exposure(
                scan_id=scan_id,
                source_url=d["source_url"],
                domain=d["domain"],
                direct_image_url=d.get("direct_image_url"),
                similarity_score=d["similarity_score"],
                ocr_similarity=d.get("ocr_similarity"),
                match_classification=d["match_classification"],
                exposed_categories=d.get("exposed_categories"),
                status="DETECTED"
            )
            self.db.add(exp)
            self.db.flush() # get exp.exposure_id

            # Package evidence with screenshot + SHA-256 integrity hash
            ev_data = self.evidence_packager.package_evidence(
                exposure_id=exp.exposure_id,
                source_url=exp.source_url,
                domain=exp.domain,
                metrics=d.get("metrics", {})
            )
            evidence = Evidence(
                exposure_id=exp.exposure_id,
                screenshot_path=ev_data["screenshot_path"],
                metrics=ev_data["metrics"],
                evidence_hash=ev_data["evidence_hash"]
            )
            self.db.add(evidence)
            exposure_objects.append(exp)

        scan.status = "COMPLETED"
        self.db.commit()
        return exposure_objects

    def generate_pdf_report(self, scan_id: str) -> str:
        scan = self.db.query(Scan).filter(Scan.scan_id == scan_id).first()
        if not scan:
            raise ValueError(f"Scan {scan_id} not found")

        # Compile full payload for PDF
        findings_list = [
            {
                "category": f.category,
                "confidence": f.confidence,
                "risk_level": f.risk_level,
                "explanation": f.explanation,
                "recommended_action": f.recommended_action
            }
            for f in scan.findings
        ]

        exposures_list = []
        for e in scan.exposures:
            exposures_list.append({
                "domain": e.domain,
                "source_url": e.source_url,
                "similarity_score": e.similarity_score,
                "match_classification": e.match_classification,
                "evidence": {
                    "evidence_hash": e.evidence.evidence_hash if e.evidence else "N/A"
                }
            })

        attempts_list = [
            {"iteration": a.iteration, "status": a.status, "residual_count": a.residual_count}
            for a in scan.protection_attempts
        ]

        report_data = {
            "scan_id": scan.scan_id,
            "filename": scan.original_filename,
            "mime_type": scan.mime_type,
            "file_size": scan.file_size or 0,
            "width": scan.width or 0,
            "height": scan.height or 0,
            "final_status": scan.final_status or scan.status,
            "findings": findings_list,
            "protection_info": {
                "consent_decision": scan.consent_decision,
                "method": "ADAPTIVE",
                "residual_count": attempts_list[-1]["residual_count"] if attempts_list else 0,
                "attempts": attempts_list
            },
            "exposures": exposures_list
        }

        report_path = self.report_service.generate_and_save_report(report_data)
        scan.pdf_report_path = report_path
        self.db.commit()
        return report_path
