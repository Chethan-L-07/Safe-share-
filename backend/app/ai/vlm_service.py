import json
from typing import List, Dict, Any, Optional
import numpy as np
import cv2
from app.config import settings

class VLMService:
    def __init__(self):
        self.enabled = settings.VLM_ENABLED
        self.api_key = settings.GEMINI_API_KEY
        self.client = None
        # Candidate models with fast lite model first
        self.model_candidates = [
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-3.1-flash-lite",
            "gemini-flash-latest"
        ]
        if self.enabled and self.api_key:
            self._init_client()

    def _init_client(self):
        try:
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self.enabled = True
        except Exception as e:
            print(f"[VLMService] Failed to initialize Gemini client: {e}")
            self.enabled = False

    def detect_privacy_elements(self, image: np.ndarray) -> List[Dict[str, Any]]:
        """Deep multimodal zero-shot detection of all sensitive PII and private data."""
        if not self.enabled or self.client is None:
            return []

        h, w = image.shape[:2]
        try:
            from google.genai import types

            # Resize to max 1500 for fast upload and zero socket timeouts
            max_dim = max(h, w)
            if max_dim > 1500:
                scale = 1500.0 / max_dim
                resized = cv2.resize(image, (int(w * scale), int(h * scale)))
            else:
                resized = image

            success, buffer = cv2.imencode(".jpg", resized, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
            if not success:
                return []
            image_bytes = buffer.tobytes()

            prompt = """You are an expert Document Privacy AI. Your task is to detect all sensitive, private, or identifying data fields on this document, AND identify the EXACT PRINTED FIELD LABEL that describes that data on the document.

STRICT GROUNDING RULES FOR LABELS:
1. ALWAYS extract the EXACT PRINTED FIELD LABEL from the document for each sensitive data item as "sub_category":
   Look at the header, row title, or column label directly next to or above the data.
   For example:
   - If adjacent to "E-Way Bill No:" -> sub_category MUST be "E-Way Bill No"
   - If under "GSTIN of Supplier" -> sub_category MUST be "GSTIN of Supplier"
   - If under "Place of Dispatch" -> sub_category MUST be "Place of Dispatch"
   - If under "GSTIN of Recipient" -> sub_category MUST be "GSTIN of Recipient"
   - If under "Place of Delivery" -> sub_category MUST be "Place of Delivery"
   - If under "Document No." -> sub_category MUST be "Document No"
   - If under "Vehicle / Trans Doc No & Dt." -> sub_category MUST be "Vehicle Number"
   - If a Barcode -> sub_category MUST be "Barcode"
   - If a QR code -> sub_category MUST be "QR Code"
   - If in an application/college form: "Student Name", "Admission No", "Father Name", "Date of Birth", "Mobile No", "Address"

2. NEVER use generic or random labels like "Aadhaar Number" or "PAN Card Number" unless the document itself is literally an Indian Government Aadhaar Card or Income Tax PAN Card with those exact words printed on it! On an e-way bill, invoice, or general form, ALWAYS use the document's own printed labels (e.g. "E-Way Bill No", "GSTIN of Supplier").

Categorize each element functionally under one of:
- "identity_number": For Document Numbers, E-Way Bill numbers, Tax GSTIN numbers, Registration IDs, Roll numbers, Pass numbers, Student IDs, License IDs.
- "aadhaar_number": Exclusively for actual Aadhaar cards.
- "pan_number": Exclusively for actual PAN cards.
- "vehicle_plate": For vehicle registration numbers (e.g. KA334276).
- "address_location": For physical street addresses, Place of Delivery, Place of Dispatch.
- "personal_name": ONLY for actual full names of individuals. NEVER label business names, routes, form headers, or item descriptions as personal_name!
- "phone_number": For telephone/mobile numbers.
- "email_address": For email addresses.
- "face": For portrait photos or human faces.
- "signature": For handwritten signatures.
- "qr_barcode": For QR codes or barcodes.
- "financial_data": For bank accounts, IFSC, credit card numbers.

Return a JSON array of objects with:
- "category": one of the functional categories above
- "sub_category": the EXACT printed label from the document describing this data (e.g. "E-Way Bill No", "GSTIN of Supplier", "Place of Delivery", "Vehicle Number", "QR Code", "Barcode", "Student Name")
- "text": the exact text or element description
- "box_2d": [ymin, xmin, ymax, xmax] scaled strictly 0 to 1000 tightly around the sensitive value
- "confidence": float between 0.90 and 0.99
- "reason": concise explanation why this is sensitive

Respond ONLY with valid JSON."""

            last_error = None
            for model_name in self.model_candidates:
                try:
                    response = self.client.models.generate_content(
                        model=model_name,
                        contents=[
                            types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                            prompt
                        ],
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json"
                        )
                    )
                    raw_text = response.text.strip()
                    data = json.loads(raw_text)
                    if isinstance(data, list):
                        findings = []
                        for item in data:
                            cat = item.get("category", "other")
                            sub_cat = item.get("sub_category") or cat.replace("_", " ").title()
                            conf = float(item.get("confidence", 0.95))
                            
                            # Robust box parsing supporting various Gemini formats
                            box = item.get("box_2d") or item.get("box") or [0, 0, 0, 0]
                            if isinstance(box, list) and len(box) == 1 and isinstance(box[0], (list, tuple)):
                                box = box[0]
                            
                            if isinstance(box, dict):
                                ymin = float(box.get("ymin", box.get("y", 0)))
                                xmin = float(box.get("xmin", box.get("x", 0)))
                                ymax = float(box.get("ymax", box.get("height", 0)))
                                xmax = float(box.get("xmax", box.get("width", 0)))
                            elif isinstance(box, (list, tuple)) and len(box) >= 4:
                                ymin, xmin, ymax, xmax = [float(v) for v in box[:4]]
                            else:
                                continue

                            px_x = max(0, int(xmin * w / 1000))
                            px_y = max(0, int(ymin * h / 1000))
                            px_w = min(w - px_x, int((xmax - xmin) * w / 1000))
                            px_h = min(h - px_y, int((ymax - ymin) * h / 1000))

                            if px_w > 0 and px_h > 0:
                                findings.append({
                                    "source": "gemini_vlm",
                                    "category": cat,
                                    "sub_category": sub_cat,
                                    "confidence": round(conf, 3),
                                    "bbox": {
                                        "x": px_x,
                                        "y": px_y,
                                        "width": px_w,
                                        "height": px_h
                                    },
                                    "token_ref": item.get("text", "CONFIDENTIAL_PII"),
                                    "raw_snippet": str(item.get("text", ""))[:40],
                                    "explanation": item.get("reason") or f"Sensitive {sub_cat} detected."
                                })
                        print(f"[VLMService] Model {model_name} detected {len(findings)} precise privacy entities.")
                        return findings
                except Exception as e:
                    last_error = e
                    print(f"[VLMService] Model {model_name} failed: {e}. Trying next candidate...")
                    continue

            print(f"[VLMService] All Gemini models failed: {last_error}")
            return []

        except Exception as e:
            print(f"[VLMService] Gemini analysis error: {e}")
            return []

    def reason(self, image: np.ndarray, detected_entities: List[Dict[str, Any]]) -> Dict[str, Any]:
        return {
            "context_analysis": "SafeShare Hybrid Ensemble: Gemini Multimodal Vision + Local YOLOv8 + Windows Media OCR.",
            "context_risk_modifier": 1.0
        }
