import json
import time
from typing import Dict, Any

from app.config import settings
from app.ai.providers.base import VisionAIProvider
from app.ai.providers.prompt import DETECTION_PROMPT


class GeminiVisionProvider(VisionAIProvider):
    """Swappable Gemini Vision fallback provider (disabled by default)."""

    name = "gemini"

    def __init__(self):
        self.api_key = (settings.GEMINI_API_KEY or "").strip()
        # Ordered by lowest latency and highest availability; excludes deprecated 2.5 404 endpoints
        self.model_candidates = [
            "gemini-3.5-flash-lite",
            "gemini-flash-lite-latest",
            "gemini-3.5-flash",
            "gemini-3.6-flash",
            "gemini-3.1-flash-lite",
            "gemini-3.7-flash",
            "gemini-3.8-flash",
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

        # Pass 1 across all candidates; Pass 2 after brief backoff across top 3 if all hit 503
        attempts_plan = list(self.model_candidates) + ["__SLEEP__"] + self.model_candidates[:3]

        for model_name in attempts_plan:
            if model_name == "__SLEEP__":
                time.sleep(1.5)
                continue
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
