import re
import asyncio
import concurrent.futures
from typing import List, Dict, Any, Optional
import numpy as np
import cv2

def _run_async(coro):
    """Safely runs an async coroutine even if an event loop is already active."""
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        loop = None
    if loop and loop.is_running():
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
            return pool.submit(asyncio.run, coro).result()
    else:
        return asyncio.run(coro)

class OCRService:
    def __init__(self):
        self.engine_type = "none"
        self.paddle_engine = None
        self._init_engine()

        # Sensitive PII Regex Patterns
        self.patterns = {
            "email_address": re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'),
            "phone_number": re.compile(r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+91[\s-]?\d{10}|\b[6-9]\d{9}\b'),
            "credit_card": re.compile(r'\b(?:\d{4}[-\s]?){3}\d{4}\b|\b\d{15,16}\b'),
            "aadhaar_number": re.compile(r'\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b'),
            "pan_number": re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b'),
            "ssn_number": re.compile(r'\b\d{3}-\d{2}-\d{4}\b'),
            "vehicle_plate": re.compile(r'\b[A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4}\b', re.IGNORECASE),
            "bank_ifsc": re.compile(r'\b[A-Z]{4}0[A-Z0-9]{6}\b'),
            "ip_address": re.compile(r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b'),
            "sats_number": re.compile(r'\b\d{9,11}\b'),
        }

        # Form Field Sensitive Keyword Groups
        self.form_field_keywords = [
            ("identity_number", ["e-way bill", "eway bill", "bill no", "invoice no", "document no", "gstin", "sats no", "registration no", "admission no", "unique id", "roll no", "id no", "card no", "licence no", "license no", "voter id", "epic no"]),
            ("vehicle_plate", ["vehicle no", "vehicle reg", "vehicle number", "veh no"]),
            ("address_location", ["place of delivery", "place of dispatch", "delivery address", "dispatch address", "shipping address", "billing address", "residential address", "present address", "hostel address", "address:"]),
            ("personal_name", ["student name", "full name", "applicant name", "father name", "mother name", "candidate name", "passenger name", "holder name", "name:"]),
            ("phone_number", ["contact tel", "tel.no", "phone no", "mobile no", "contact phone"]),
            ("personal_data", ["dob:", "date of birth", "gender:"]),
            ("signature", ["student's signature", "signature of parent", "parent/guardian", "signature:"]),
        ]

    def _init_engine(self):
        # 1. Prefer winocr on Windows (Fast, offline, zero-cloud, highly accurate)
        try:
            import winocr
            self.engine_type = "winocr"
            return
        except Exception:
            pass

        # 2. Try PaddleOCR
        try:
            from paddleocr import PaddleOCR
            self.paddle_engine = PaddleOCR(use_angle_cls=True, lang='en', show_log=False)
            self.engine_type = "paddle"
            return
        except Exception:
            pass

        self.engine_type = "morphology"

    def extract_text(self, image: np.ndarray) -> List[Dict[str, Any]]:
        if self.engine_type == "winocr":
            return self._extract_winocr(image)
        elif self.engine_type == "paddle":
            return self._extract_paddle(image)
        return self._detect_text_regions(image)

    def _extract_winocr(self, image: np.ndarray) -> List[Dict[str, Any]]:
        raw_results = []
        try:
            import winocr
            res = _run_async(winocr.recognize_cv2(image))
            for line in res.lines:
                if not line.words:
                    continue
                words_data = []
                for w in line.words:
                    rect = w.bounding_rect
                    words_data.append({
                        "text": w.text,
                        "bbox": {
                            "x": int(rect.x),
                            "y": int(rect.y),
                            "width": int(rect.width),
                            "height": int(rect.height)
                        }
                    })

                x_min = min(w["bbox"]["x"] for w in words_data)
                y_min = min(w["bbox"]["y"] for w in words_data)
                x_max = max(w["bbox"]["x"] + w["bbox"]["width"] for w in words_data)
                y_max = max(w["bbox"]["y"] + w["bbox"]["height"] for w in words_data)

                raw_results.append({
                    "text": line.text.strip(),
                    "confidence": 0.95,
                    "bbox": {
                        "x": x_min,
                        "y": y_min,
                        "width": x_max - x_min,
                        "height": y_max - y_min
                    },
                    "words": words_data
                })
            if raw_results:
                return raw_results
        except Exception:
            pass
        return self._detect_text_regions(image)

    def _extract_paddle(self, image: np.ndarray) -> List[Dict[str, Any]]:
        raw_results = []
        try:
            result = self.paddle_engine.ocr(image, cls=True)
            if result and result[0]:
                for line in result[0]:
                    box = line[0]
                    text, conf = line[1]
                    xs = [p[0] for p in box]
                    ys = [p[1] for p in box]
                    x_min, x_max = min(xs), max(xs)
                    y_min, y_max = min(ys), max(ys)
                    raw_results.append({
                        "text": text.strip(),
                        "confidence": float(conf),
                        "bbox": {
                            "x": int(x_min),
                            "y": int(y_min),
                            "width": int(x_max - x_min),
                            "height": int(y_max - y_min)
                        },
                        "words": []
                    })
            if raw_results:
                return raw_results
        except Exception:
            pass
        return self._detect_text_regions(image)

    def _detect_text_regions(self, image: np.ndarray) -> List[Dict[str, Any]]:
        results = []
        try:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (17, 3))
            grad = cv2.morphologyEx(gray, cv2.MORPH_GRADIENT, kernel)
            _, thresh = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
            kernel_conn = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1))
            connected = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel_conn)
            contours, _ = cv2.findContours(connected, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            h, w = image.shape[:2]

            for cnt in contours:
                x, y, cw, ch = cv2.boundingRect(cnt)
                if 40 < cw < (w * 0.85) and 8 < ch < 60:
                    results.append({
                        "text": f"PII_FIELD_AT_{x}_{y}",
                        "confidence": 0.85,
                        "bbox": {"x": int(x), "y": int(y), "width": int(cw), "height": int(ch)},
                        "words": []
                    })
        except Exception:
            pass
        return results

    def detect_sensitive_patterns(self, text_items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        findings = []
        seen_bboxes = []

        for item in text_items:
            text = item["text"]
            line_bbox = item["bbox"]
            conf = item.get("confidence", 0.9)
            words = item.get("words", [])

            lower_text = text.lower()
            # 1. Check Regex Patterns (Exact formats: Aadhaar, PAN, Phone, Email, License plate)
            matched_regex = False
            for category, regex in self.patterns.items():
                # Avoid Aadhaar false alarms on documents with bill/eway/invoice/tax/barcode/tracking keywords
                if category == "aadhaar_number" and any(k in lower_text for k in ["e-way", "eway", "bill", "invoice", "barcode", "tax", "gstin", "order", "tracking", "consignment"]):
                    continue
                # Avoid Phone false alarms on barcode numbers
                if category == "phone_number" and ("barcode" in lower_text or len(re.sub(r'\D', '', text)) > 10 and not text.strip().startswith("+")):
                    continue

                matches = regex.findall(text)
                if matches:
                    matched_regex = True
                    matched_str = matches[0] if isinstance(matches[0], str) else str(matches[0])
                    redacted = self._redact_sample(matched_str)

                    # Compute precise bbox of the matched words if available
                    matched_words = [w for w in words if any(part in w["text"] for part in matched_str.split())]
                    if matched_words:
                        target_bbox = self._compute_words_bbox(matched_words)
                    else:
                        target_bbox = line_bbox

                    if not self._is_duplicate_bbox(target_bbox, seen_bboxes):
                        findings.append({
                            "source": "ocr_pattern",
                            "category": category,
                            "sub_category": category.replace("_", " ").title(),
                            "confidence": round(min(conf + 0.05, 0.99), 3),
                            "bbox": target_bbox,
                            "token_ref": redacted,
                            "raw_snippet": matched_str[:40]
                        })
                        seen_bboxes.append(target_bbox)

            # 2. Check Form Field Keywords (Student Name, SATS, DoB, Address, Contact, Signature)
            if not matched_regex:
                stop_words = {"of", "to", "the", "a", "an", "in", "on", "at", "by", "for", "with", "from", "and", "or", "no", "no.", "nos", "part", "details"}
                for cat, keywords in self.form_field_keywords:
                    matching_kws = [kw for kw in keywords if kw in lower_text]
                    if matching_kws:
                        kw_matched = matching_kws[0]
                        # Extract value words distinct from the keyword prompt
                        filtered_words = [
                            w for w in words 
                            if not any(kw_part in w["text"].lower() for kw_part in kw_matched.split())
                            and len(w["text"].strip(" .:,-_")) > 0
                        ]

                        # Ignore if all remaining words are stop words (like 'of', 'to', 'no.')
                        meaningful_words = [w for w in filtered_words if w["text"].lower().strip(" .:,-_") not in stop_words]

                        if meaningful_words:
                            value_str = " ".join(w["text"] for w in filtered_words).strip(" .:,-_")
                            if len(value_str) >= 3 and any(c.isalnum() for c in value_str):
                                target_bbox = self._compute_words_bbox(filtered_words)
                                if not self._is_duplicate_bbox(target_bbox, seen_bboxes):
                                    findings.append({
                                        "source": "ocr_form_entity",
                                        "category": cat,
                                        "sub_category": kw_matched.title(),
                                        "confidence": 0.94,
                                        "bbox": target_bbox,
                                        "token_ref": self._redact_sample(value_str),
                                        "raw_snippet": value_str[:40]
                                    })
                                    seen_bboxes.append(target_bbox)
                        break

            # Generic text is intentionally not labeled as personal_name without context
        return findings

    def _compute_words_bbox(self, words: List[Dict[str, Any]]) -> Dict[str, int]:
        x_min = min(w["bbox"]["x"] for w in words)
        y_min = min(w["bbox"]["y"] for w in words)
        x_max = max(w["bbox"]["x"] + w["bbox"]["width"] for w in words)
        y_max = max(w["bbox"]["y"] + w["bbox"]["height"] for w in words)
        # Pad with 4px margin for clean visual masking
        return {
            "x": max(0, x_min - 4),
            "y": max(0, y_min - 3),
            "width": (x_max - x_min) + 8,
            "height": (y_max - y_min) + 6
        }

    def _is_duplicate_bbox(self, bbox: Dict[str, int], existing: List[Dict[str, int]]) -> bool:
        bx1, by1 = bbox["x"], bbox["y"]
        bx2, by2 = bx1 + bbox["width"], by1 + bbox["height"]
        b_area = max(1, bbox["width"] * bbox["height"])

        for e in existing:
            ex1, ey1 = e["x"], e["y"]
            ex2, ey2 = ex1 + e["width"], ey1 + e["height"]
            ix1, iy1 = max(bx1, ex1), max(by1, ey1)
            ix2, iy2 = min(bx2, ex2), min(by2, ey2)
            iw, ih = max(0, ix2 - ix1), max(0, iy2 - iy1)
            intersection = iw * ih
            if intersection / b_area > 0.6:
                return True
        return False

    def _redact_sample(self, token: str) -> str:
        token = token.strip()
        if len(token) <= 4:
            return "****"
        return f"{token[:2]}****{token[-2:]}"
