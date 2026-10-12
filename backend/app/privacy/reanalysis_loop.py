from typing import List, Dict, Any, Tuple
import numpy as np
from app.privacy.anonymizer import AnonymizationEngine
from app.privacy.attack_simulator import PrivacyAttackSimulator
from app.ai.ocr_service import OCRService
from app.ai.yolo_detector import YOLOv8Detector
from app.ai.qr_scanner import QRScannerService

class ReanalysisLoop:
    def __init__(self):
        self.anonymizer = AnonymizationEngine()
        self.attack_sim = PrivacyAttackSimulator()
        self.ocr_service = OCRService()
        self.yolo_detector = YOLOv8Detector()
        self.qr_scanner = QRScannerService()

    def execute_loop(
        self,
        original_image: np.ndarray,
        findings: List[Dict[str, Any]],
        initial_method: str = "ADAPTIVE",
        initial_strength: str = "HIGH",
        max_iterations: int = 3
    ) -> Dict[str, Any]:
        strengths = ["LOW", "MEDIUM", "HIGH", "MAXIMUM"]
        current_strength_idx = strengths.index(initial_strength) if initial_strength in strengths else 2
        
        attempt_history = []
        final_protected_image = original_image.copy()
        verified = False
        attack_log_results = []

        for iteration in range(1, max_iterations + 1):
            current_strength = strengths[min(current_strength_idx, len(strengths) - 1)]
            
            # Step A: Apply Anonymization
            protected = self.anonymizer.apply_protection(
                original_image,
                findings,
                default_method=initial_method,
                strength=current_strength
            )
            final_protected_image = protected

            # Step B: Run Attack Simulator
            attack_variants = self.attack_sim.generate_attack_variants(protected)
            residual_findings = []
            iteration_attacks_log = []

            for attack in attack_variants:
                atk_name = attack["attack_name"]
                atk_img = attack["image"]
                
                # Re-run OCR detection on attacked image
                ocr_texts = self.ocr_service.extract_text(atk_img)
                sensitive_ocr = self.ocr_service.detect_sensitive_patterns(ocr_texts)
                
                # Re-run QR scanning
                qr_codes = self.qr_scanner.scan_codes(atk_img)

                # Check if any detected item actually overlaps a protected finding region
                leakage_detected = False
                leak_details = []
                
                for s_ocr in sensitive_ocr:
                    s_box = s_ocr.get("bbox", {})
                    # Verify if this residual text is located inside one of our protected boxes
                    if self._overlaps_protected_region(s_box, findings):
                        leakage_detected = True
                        token_ref = s_ocr.get("token_ref", "PII")
                        leak_details.append(f"Residual text: {token_ref}")
                        residual_findings.append(s_ocr)

                for qr in qr_codes:
                    qr_box = qr.get("bbox", {})
                    if self._overlaps_protected_region(qr_box, findings):
                        leakage_detected = True
                        token_ref = qr.get("token_ref", "QR")
                        leak_details.append(f"Residual QR: {token_ref}")
                        residual_findings.append(qr)

                iteration_attacks_log.append({
                    "attack_name": atk_name,
                    "description": attack["description"],
                    "residual_detected": leakage_detected,
                    "details": ", ".join(leak_details) if leak_details else "Protected content not recoverable."
                })

            attempt_record = {
                "iteration": iteration,
                "method": initial_method,
                "strength": current_strength,
                "attacks_applied": [a["attack_name"] for a in attack_variants],
                "residual_count": len(residual_findings),
                "residual_details": residual_findings,
                "status": "PASSED" if len(residual_findings) == 0 else "FAILED_LEAKAGE"
            }
            attempt_history.append(attempt_record)
            attack_log_results = iteration_attacks_log

            if len(residual_findings) == 0:
                verified = True
                break
            else:
                # Escalate strength or force mask on next iteration
                current_strength_idx += 1
                if current_strength_idx >= len(strengths):
                    initial_method = "MASK"

        final_status = "PRIVACY_VERIFIED" if verified else "VERIFICATION_INCOMPLETE"

        return {
            "final_status": final_status,
            "verified": verified,
            "total_iterations": len(attempt_history),
            "attempt_history": attempt_history,
            "attack_steps": attack_log_results,
            "protected_image": final_protected_image,
            "initial_sensitive_regions": len(findings),
            "residual_sensitive_regions": attempt_history[-1]["residual_count"] if attempt_history else 0
        }

    def _overlaps_protected_region(self, candidate_box: Dict[str, Any], protected_findings: List[Dict[str, Any]]) -> bool:
        cx1 = candidate_box.get("x", 0)
        cy1 = candidate_box.get("y", 0)
        cx2 = cx1 + candidate_box.get("width", 0)
        cy2 = cy1 + candidate_box.get("height", 0)
        c_area = max(1, candidate_box.get("width", 1) * candidate_box.get("height", 1))

        for f in protected_findings:
            if not f.get("selected_for_protection", True):
                continue
            p_box = f.get("bbox", {})
            px1 = p_box.get("x", 0)
            py1 = p_box.get("y", 0)
            px2 = px1 + p_box.get("width", 0)
            py2 = py1 + p_box.get("height", 0)

            ix1 = max(cx1, px1)
            iy1 = max(cy1, py1)
            ix2 = min(cx2, px2)
            iy2 = min(cy2, py2)

            iw = max(0, ix2 - ix1)
            ih = max(0, iy2 - iy1)
            inter_area = iw * ih

            # If overlap covers > 15% of the candidate box, it's considered inside a protected region
            if (inter_area / c_area) > 0.15:
                return True

        return False
