from typing import List, Dict, Any
import numpy as np
import cv2

class AnonymizationEngine:
    """Adaptive anonymization engine implementing Blur, Pixelate, Opaque Mask, and Crop."""

    STRENGTH_CONFIG = {
        "LOW": {"blur_kernel": 21, "pixel_size": 16, "mask_alpha": 0.8},
        "MEDIUM": {"blur_kernel": 41, "pixel_size": 24, "mask_alpha": 1.0},
        "HIGH": {"blur_kernel": 65, "pixel_size": 36, "mask_alpha": 1.0},
        "MAXIMUM": {"blur_kernel": 99, "pixel_size": 48, "mask_alpha": 1.0}
    }

    def apply_protection(
        self,
        image: np.ndarray,
        findings: List[Dict[str, Any]],
        default_method: str = "ADAPTIVE",
        strength: str = "HIGH"
    ) -> np.ndarray:
        protected_img = image.copy()
        img_h, img_w = protected_img.shape[:2]
        total_area = float(img_w * img_h)
        cfg = self.STRENGTH_CONFIG.get(strength, self.STRENGTH_CONFIG["HIGH"])

        for finding in findings:
            if not finding.get("selected_for_protection", True):
                continue

            bbox = finding.get("bbox", {})
            x = max(0, int(bbox.get("x", 0)))
            y = max(0, int(bbox.get("y", 0)))
            w = min(img_w - x, int(bbox.get("width", 0)))
            h = min(img_h - y, int(bbox.get("height", 0)))

            if w <= 0 or h <= 0:
                continue

            # Safety Guard: Never mask out the entire document (>40% of image) as a single finding
            box_area = float(w * h)
            if box_area > (total_area * 0.40):
                continue

            # Determine method (Adaptive chooses according to category per 2026 security standards)
            category = finding.get("category", "")
            method = default_method.upper()
            if method == "ADAPTIVE":
                if category in [
                    "identity_document", "identity_number", "aadhaar_number", "pan_number", 
                    "ssn_number", "credit_card", "financial_data", "qr_barcode", 
                    "personal_name", "phone_number", "signature"
                ]:
                    method = "MASK"
                elif category in ["face", "phone_screen"]:
                    method = "BLUR"
                elif category in ["vehicle_plate", "address_location", "personal_data", "email_address"]:
                    method = "MASK" if strength in ["HIGH", "MAXIMUM"] else "PIXELATE"
                else:
                    method = "BLUR"

            roi = protected_img[y:y+h, x:x+w]
            if roi.size == 0:
                continue

            if method == "BLUR":
                k = cfg["blur_kernel"]
                k = k if k % 2 == 1 else k + 1
                # Ensure kernel is not larger than ROI dimensions
                k = min(k, min(w, h) - 1 if min(w, h) % 2 == 0 else min(w, h))
                if k >= 3:
                    blurred = cv2.GaussianBlur(roi, (k, k), 0)
                    protected_img[y:y+h, x:x+w] = blurred
                else:
                    cv2.rectangle(protected_img, (x, y), (x + w, y + h), (24, 24, 27), -1)

            elif method == "PIXELATE":
                p_size = max(4, cfg["pixel_size"])
                small_w = max(1, w // p_size)
                small_h = max(1, h // p_size)
                temp = cv2.resize(roi, (small_w, small_h), interpolation=cv2.INTER_LINEAR)
                pixelated = cv2.resize(temp, (w, h), interpolation=cv2.INTER_NEAREST)
                protected_img[y:y+h, x:x+w] = pixelated

            elif method == "MASK":
                # Solid security mask: Dark Charcoal #18181b with subtle safety border #334155
                color = (24, 24, 27)
                cv2.rectangle(protected_img, (x, y), (x + w, y + h), color, -1)
                cv2.rectangle(protected_img, (x, y), (x + w, y + h), (51, 65, 85), 1)

            elif method == "CROP":
                cv2.rectangle(protected_img, (x, y), (x + w, y + h), (0, 0, 0), -1)

        return protected_img
