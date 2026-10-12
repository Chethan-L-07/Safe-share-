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
            ("personal_name", ["student name", "full name", "applicant name", "father name", "mother name", "name:"]),
            ("identity_number", ["sats no", "registration no", "admission no", "unique id", "roll no", "id no", "card no"]),
            ("phone_number", ["contact tel", "tel.no", "phone no", "mobile no", "contact phone"]),
            ("address_location", ["residential address", "present address", "hostel address", "address:"]),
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

            # 1. Check Regex Patterns (Exact formats: Aadhaar, PAN, Phone, Email, License plate)
            matched_regex = False
            for category, regex in self.patterns.items():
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
                            "confidence": round(min(conf + 0.05, 0.99), 3),
                            "bbox": target_bbox,
                            "token_ref": redacted,
                            "raw_snippet": matched_str[:40]
                        })
                        seen_bboxes.append(target_bbox)

            # 2. Check Form Field Keywords (Student Name, SATS, DoB, Address, Contact, Signature)
            if not matched_regex:
                lower_text = text.lower()
                for cat, keywords in self.form_field_keywords:
                    if any(kw in lower_text for kw in keywords):
                        # Extract value words distinct from the keyword prompt
                        filtered_words = [
                            w for w in words 
                            if not any(kw_part in w["text"].lower() for kw in keywords for kw_part in kw.split())
                            and len(w["text"].strip(" .:,-_")) > 0
                        ]

                        if filtered_words:
                            value_str = " ".join(w["text"] for w in filtered_words).strip(" .:,-_")
                            if len(value_str) >= 2:
                                target_bbox = self._compute_words_bbox(filtered_words)
                                if not self._is_duplicate_bbox(target_bbox, seen_bboxes):
                                    findings.append({
                                        "source": "ocr_form_entity",
                                        "category": cat,
                                        "confidence": 0.94,
                                        "bbox": target_bbox,
                                        "token_ref": self._redact_sample(value_str),
                                        "raw_snippet": value_str[:40]
                                    })
                                    seen_bboxes.append(target_bbox)
                        break

            # 3. Handwritten or standalone names immediately adjacent to form prompts
            if not matched_regex and words:
                # E.g. standalone name line containing typical name pattern
                if re.match(r'^[A-Z][A-Za-z\.\'\s]{3,35}$', text) and len(text.split()) >= 2:
                    if not any(generic in lower_text for generic in ["government", "corporation", "application", "bangalore", "institution", "certificate"]):
                        target_bbox = self._compute_words_bbox(words)
                        if not self._is_duplicate_bbox(target_bbox, seen_bboxes):
                            findings.append({
                                "source": "ocr_entity_candidate",
                                "category": "personal_name",
                                "confidence": 0.92,
                                "bbox": target_bbox,
                                "token_ref": self._redact_sample(text),
                                "raw_snippet": text[:40]
                            })
                            seen_bboxes.append(target_bbox)

            # 4. Fallback for text_region_detector dummy items
            if not matched_regex and "PII_FIELD" in text:
                findings.append({
                    "source": "text_region_detector",
                    "category": "personal_name",
                    "confidence": 0.82,
                    "bbox": line_bbox,
                    "token_ref": "CONFIDENTIAL_TEXT",
                    "raw_snippet": "Sensitive Text Region"
                })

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
