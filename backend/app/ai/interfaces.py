from typing import Protocol, List, Dict, Any, Optional
import numpy as np

class RawDetection(Protocol):
    class_name: str
    confidence: float
    bbox: Dict[str, float]  # {"x": ..., "y": ..., "width": ..., "height": ...}

class TextRegion(Protocol):
    text: str
    confidence: float
    bbox: Dict[str, float]

class ObjectDetector(Protocol):
    def detect(self, image: np.ndarray) -> List[Dict[str, Any]]: ...

class OCRService(Protocol):
    def extract_text(self, image: np.ndarray) -> List[Dict[str, Any]]: ...

class QRScanner(Protocol):
    def scan_codes(self, image: np.ndarray) -> List[Dict[str, Any]]: ...

class VLMService(Protocol):
    def reason(self, image: np.ndarray, detected_entities: List[Dict[str, Any]]) -> Dict[str, Any]: ...

class EntityClassifier(Protocol):
    def classify(self, visual_detections: List[Dict[str, Any]], ocr_results: List[Dict[str, Any]], qr_results: List[Dict[str, Any]]) -> List[Dict[str, Any]]: ...

class PrivacyRiskEngine(Protocol):
    def evaluate_risk(self, entities: List[Dict[str, Any]], image_meta: Dict[str, Any]) -> Dict[str, Any]: ...
