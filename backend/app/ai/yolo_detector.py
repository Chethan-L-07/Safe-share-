import os
from typing import List, Dict, Any
import numpy as np
import cv2
from app.config import settings

class YOLOv8Detector:
    def __init__(self, model_path: str = None):
        self.model_path = model_path or settings.YOLO_MODEL_PATH
        self.model = None
        self._load_model()

    def _load_model(self):
        try:
            from ultralytics import YOLO
            if os.path.exists(self.model_path):
                self.model = YOLO(self.model_path)
            else:
                self.model = YOLO("yolov8n.pt")
        except Exception:
            self.model = None

    def detect(self, image: np.ndarray) -> List[Dict[str, Any]]:
        results_list = []
        h, w = image.shape[:2]

        if self.model is not None:
            try:
                results = self.model(image, verbose=False)
                for r in results:
                    boxes = r.boxes
                    for box in boxes:
                        cls_id = int(box.cls[0].item())
                        cls_name = self.model.names[cls_id]
                        conf = float(box.conf[0].item())
                        xyxy = box.xyxy[0].tolist()
                        
                        mapped_category = self._map_yolo_class(cls_name)
                        if mapped_category:
                            x1, y1, x2, y2 = xyxy
                            results_list.append({
                                "source": "yolo",
                                "class_name": cls_name,
                                "category": mapped_category,
                                "confidence": round(conf, 3),
                                "bbox": {
                                    "x": max(0, int(x1)),
                                    "y": max(0, int(y1)),
                                    "width": min(w, int(x2 - x1)),
                                    "height": min(h, int(y2 - y1))
                                }
                            })
                if results_list:
                    return results_list
            except Exception:
                pass

        # Heuristic Detectors (Portrait Photo / Face / Screen Region Detection)
        results_list.extend(self._heuristic_detectors(image))
        return results_list

    def _map_yolo_class(self, class_name: str) -> str:
        name = class_name.lower()
        if "person" in name or "face" in name:
            return "face"
        elif "cell phone" in name or "phone" in name:
            return "phone_screen"
        elif "car" in name or "plate" in name or "vehicle" in name:
            return "vehicle_plate"
        elif "laptop" in name or "tv" in name:
            return "document_screen"
        return None

    def _heuristic_detectors(self, image: np.ndarray) -> List[Dict[str, Any]]:
        findings = []
        h, w = image.shape[:2]
        img_area = float(w * h)

        # 1. Color Portrait Photo Detector on Documents (detects passport photos)
        try:
            hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
            sat = hsv[:, :, 1]
            _, sat_thresh = cv2.threshold(sat, 28, 255, cv2.THRESH_BINARY)
            cnts, _ = cv2.findContours(sat_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            for c in cnts:
                x, y, cw, ch = cv2.boundingRect(c)
                area = cw * ch
                aspect = cw / float(max(1, ch))
                if 0.65 <= aspect <= 1.35 and (img_area * 0.01) <= area <= (img_area * 0.20):
                    findings.append({
                        "source": "portrait_photo_detector",
                        "class_name": "face_portrait",
                        "category": "face",
                        "confidence": 0.95,
                        "bbox": {"x": int(x), "y": int(y), "width": int(cw), "height": int(ch)}
                    })
        except Exception:
            pass

        # 2. Card Photo Box Contour Detector (detects portrait boxes on ID cards/forms)
        try:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 30, 150)
            cnts, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
            for c in cnts:
                x, y, cw, ch = cv2.boundingRect(c)
                aspect = ch / float(max(1, cw))
                area = cw * ch
                # Passport photo proportions on documents (aspect ~ 1.0 - 1.4, area ~ 2.5% to 14%)
                if 1.0 <= aspect <= 1.45 and (img_area * 0.025) <= area <= (img_area * 0.14):
                    # Check if not already covered by color detector
                    if not any(abs(f["bbox"]["x"] - x) < 25 and abs(f["bbox"]["y"] - y) < 25 for f in findings):
                        findings.append({
                            "source": "card_photo_box_detector",
                            "class_name": "photo_placeholder",
                            "category": "face",
                            "confidence": 0.92,
                            "bbox": {"x": int(x), "y": int(y), "width": int(cw), "height": int(ch)}
                        })
        except Exception:
            pass

        # 3. Skin-Tone Facial Contour Detector (for photos of people)
        try:
            ycrcb = cv2.cvtColor(image, cv2.COLOR_BGR2YCrCb)
            skin_mask = cv2.inRange(ycrcb, np.array([0, 133, 77]), np.array([255, 173, 127]))
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
            skin_mask = cv2.morphologyEx(skin_mask, cv2.MORPH_CLOSE, kernel)
            cnts_skin, _ = cv2.findContours(skin_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            for c in cnts_skin:
                x, y, cw, ch = cv2.boundingRect(c)
                area = cw * ch
                aspect = cw / float(max(1, ch))
                if 0.65 <= aspect <= 1.4 and (img_area * 0.015) <= area <= (img_area * 0.25):
                    if not any(abs(f["bbox"]["x"] - x) < 30 and abs(f["bbox"]["y"] - y) < 30 for f in findings):
                        findings.append({
                            "source": "skin_face_detector",
                            "class_name": "face",
                            "category": "face",
                            "confidence": 0.90,
                            "bbox": {"x": int(x), "y": int(y), "width": int(cw), "height": int(ch)}
                        })
        except Exception:
            pass

        return findings
