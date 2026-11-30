from typing import List, Dict, Any

class EntityClassifier:
    """Fuses detections from YOLOv8, OCR pattern matching, QR scanning, and spatial boxes."""

    CATEGORY_PRIORITY = {
        "qr_barcode": 10,
        "credit_card": 9,
        "pan_number": 9,
        "aadhaar_number": 9,
        "ssn_number": 9,
        "identity_document": 8,
        "identity_number": 8,
        "phone_number": 8,
        "personal_name": 8,
        "vehicle_plate": 8,
        "email_address": 8,
        "address_location": 7,
        "personal_data": 7,
        "signature": 7,
        "face": 6,
        "phone_screen": 5,
        "document_screen": 5,
        "other": 1
    }

    def fuse_and_classify(
        self,
        visual_detections: List[Dict[str, Any]],
        ocr_pattern_findings: List[Dict[str, Any]],
        qr_findings: List[Dict[str, Any]],
        vlm_findings: List[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        raw_entities = []
        
        # 1. Multimodal Gemini VLM is the primary source of truth
        if vlm_findings:
            raw_entities.extend(vlm_findings)

        # 2. Hardware QR / Barcode scanner findings
        raw_entities.extend(qr_findings)
        
        # 3. Visual detections (Face, Screens from YOLO)
        raw_entities.extend(visual_detections)

        # 4. If Gemini VLM is not active or found nothing, fall back to local OCR patterns
        if not vlm_findings:
            raw_entities.extend(ocr_pattern_findings)
        else:
            # If Gemini VLM already analyzed the image, only admit verified non-overlapping items
            for ocr_item in ocr_pattern_findings:
                # Discard low-context or generic OCR items
                if ocr_item.get("category") in ["identity_number", "personal_data"] and not ocr_item.get("sub_category"):
                    continue
                # Check for overlap with Gemini detections
                overlaps = any(
                    self._compute_iou(ocr_item.get("bbox", {}), vlm_item.get("bbox", {})) > 0.1
                    for vlm_item in vlm_findings
                )
                if not overlaps and ocr_item.get("confidence", 0) >= 0.95:
                    raw_entities.append(ocr_item)
        
        # 5. De-duplicate overlapping boxes
        deduped = self._deduplicate_entities(raw_entities)
        return deduped

    def _deduplicate_entities(self, entities: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        if not entities:
            return []
            
        result = []
        for entity in entities:
            bbox = entity.get("bbox", {})
            if not bbox or bbox.get("width", 0) <= 0 or bbox.get("height", 0) <= 0:
                continue
                
            is_dup = False
            for idx, existing in enumerate(result):
                iou = self._compute_iou(existing["bbox"], bbox)
                if iou > 0.45:
                    is_dup = True
                    # If existing detection is from Gemini VLM (multimodal semantic vision),
                    # preserve Gemini's rich category and sub_category
                    if existing.get("source") == "gemini_vlm" and entity.get("source") != "gemini_vlm":
                        if not existing.get("raw_snippet") and entity.get("raw_snippet"):
                            existing["raw_snippet"] = entity["raw_snippet"]
                        break

                    # Compare specificity priority
                    p_existing = self.CATEGORY_PRIORITY.get(existing["category"], 5)
                    p_new = self.CATEGORY_PRIORITY.get(entity["category"], 5)
                    
                    if p_new > p_existing or (p_new == p_existing and entity["confidence"] > existing["confidence"]):
                        result[idx] = entity
                    break
                    
            if not is_dup:
                result.append(entity)
                
        return result

    def _compute_iou(self, boxA: Dict[str, Any], boxB: Dict[str, Any]) -> float:
        xA = max(boxA["x"], boxB["x"])
        yA = max(boxA["y"], boxB["y"])
        xB = min(boxA["x"] + boxA["width"], boxB["x"] + boxB["width"])
        yB = min(boxA["y"] + boxA["height"], boxB["y"] + boxB["height"])

        interArea = max(0, xB - xA) * max(0, yB - yA)
        boxAArea = boxA["width"] * boxA["height"]
        boxBArea = boxB["width"] * boxB["height"]
        denom = float(boxAArea + boxBArea - interArea)
        if denom <= 0:
            return 0.0
        return interArea / denom
