import json
from typing import Dict, Any

from app.config import settings
from app.ai.providers.base import VisionAIProvider
from app.ai.providers.prompt import DETECTION_PROMPT


class GeminiVisionProvider(VisionAIProvider):
    """Swappable Gemini Vision fallback provider (disabled by default)."""

    name = "gemini"

    def __init__(self):
        self.api_key = (settings.GEMINI_API_KEY or "").strip()
        self.model_candidates = [
            "gemini-2.5-flash",
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-flash-latest",
        ]

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def detect_document_and_fields(self, image_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        if not self.is_configured():
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.api_key)
        last_error = None

        for model_name in self.model_candidates:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                        DETECTION_PROMPT,
                    ],
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.1,
                    ),
                )
                return json.loads(response.text.strip())
            except Exception as exc:
                last_error = exc
                continue

        raise RuntimeError(f"All Gemini models failed: {last_error}")
