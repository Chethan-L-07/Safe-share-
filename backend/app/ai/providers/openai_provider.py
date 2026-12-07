import base64
import json
from typing import Dict, Any
import httpx

from app.config import settings
from app.ai.providers.base import VisionAIProvider
from app.ai.providers.prompt import DETECTION_PROMPT


class OpenAIVisionProvider(VisionAIProvider):
    """Primary swappable vision provider using OpenAI Chat Completions API."""

    name = "openai"

    def __init__(self):
        self.api_key = (settings.OPENAI_API_KEY or "").strip()
        self.model = (settings.OPENAI_MODEL or "gpt-4o-mini").strip()

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def detect_document_and_fields(self, image_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        if not self.is_configured():
            raise RuntimeError("OPENAI_API_KEY is not configured.")

        b64 = base64.b64encode(image_bytes).decode("utf-8")
        data_uri = f"data:{mime_type};base64,{b64}"

        payload = {
            "model": self.model,
            "response_format": {"type": "json_object"},
            "temperature": 0.1,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": DETECTION_PROMPT},
                        {"type": "image_url", "image_url": {"url": data_uri, "detail": "high"}},
                    ],
                }
            ],
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        with httpx.Client(timeout=45.0) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers=headers,
                json=payload,
            )
            resp.raise_for_status()
            body = resp.json()

        content = body["choices"][0]["message"]["content"]
        return json.loads(content)
