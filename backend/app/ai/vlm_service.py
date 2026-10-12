from typing import List, Dict, Any
import numpy as np
from app.config import settings

class VLMService:
    def __init__(self):
        self.enabled = settings.VLM_ENABLED
        self.model = None
        self.processor = None
        if self.enabled:
            self._load_vlm()

    def _load_vlm(self):
        try:
            from transformers import BlipProcessor, BlipForConditionalGeneration
            self.processor = BlipProcessor.from_pretrained(settings.VLM_MODEL_ID)
            self.model = BlipForConditionalGeneration.from_pretrained(settings.VLM_MODEL_ID)
        except Exception:
            self.enabled = False

    def reason(self, image: np.ndarray, detected_entities: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Provides high-level contextual understanding to supplement detection."""
        if not self.enabled or self.model is None:
            return {
                "context_analysis": "Contextual reasoning operating in deterministic mode.",
                "context_risk_modifier": 1.0
            }

        try:
            from PIL import Image
            pil_image = Image.fromarray(image[:, :, ::-1])
            inputs = self.processor(pil_image, "a photo showing", return_tensors="pt")
            out = self.model.generate(**inputs, max_new_tokens=30)
            caption = self.processor.decode(out[0], skip_special_tokens=True)
            return {
                "context_analysis": f"Visual scene: {caption}",
                "context_risk_modifier": 1.1 if ("document" in caption or "id" in caption) else 1.0
            }
        except Exception:
            return {
                "context_analysis": "VLM reasoning unavailable.",
                "context_risk_modifier": 1.0
            }
