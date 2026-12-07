from typing import Dict, Any, Tuple
import io
from PIL import Image

from app.ai.providers.openai_provider import OpenAIVisionProvider
from app.ai.providers.gemini_provider import GeminiVisionProvider
from app.ai.validators import sanitize_detection_payload


class VisionProviderManager:
    """Routes single-call document analysis through primary provider + optional Gemini fallback."""

    def __init__(self):
        self.primary = OpenAIVisionProvider()
        self.gemini_fallback = GeminiVisionProvider()

    def _prepare_image(self, image_bytes: bytes) -> Tuple[bytes, str, int, int]:
        """Verify image dimensions and resize oversized uploads cleanly in memory only."""
        img = Image.open(io.BytesIO(image_bytes))
        orig_w, orig_h = img.size

        # Convert RGBA/palette cleanly to RGB JPEG if needed for fast single-call vision inference
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")

        max_dim = max(orig_w, orig_h)
        send_img = img
        if max_dim > 1600:
            scale = 1600.0 / max_dim
            send_img = img.resize((int(orig_w * scale), int(orig_h * scale)), Image.Resampling.LANCZOS)

        buf = io.BytesIO()
        send_img.save(buf, format="JPEG", quality=88)
        return buf.getvalue(), "image/jpeg", orig_w, orig_h

    def detect(self, image_bytes: bytes, gemini_fallback_enabled: bool = False) -> Dict[str, Any]:
        prepared_bytes, mime_type, orig_w, orig_h = self._prepare_image(image_bytes)

        raw_result = None
        provider_used = None
        primary_error = None

        # 1. Try Primary Vision Provider
        if self.primary.is_configured():
            try:
                raw_result = self.primary.detect_document_and_fields(prepared_bytes, mime_type)
                provider_used = self.primary.name
            except Exception as exc:
                primary_error = str(exc)

        # 2. Try Gemini Fallback ONLY if explicitly turned ON by the user setting
        if raw_result is None:
            if not gemini_fallback_enabled:
                if not self.primary.is_configured():
                    raise RuntimeError(
                        "Primary AI provider (OPENAI_API_KEY) is not configured, and Gemini fallback is off. "
                        "Turn on Gemini fallback in Settings or configure OPENAI_API_KEY."
                    )
                raise RuntimeError(
                    f"Primary AI provider failed ({primary_error}) and Gemini fallback is off."
                )

            if not self.gemini_fallback.is_configured():
                raise RuntimeError(
                    "Gemini fallback is enabled, but GEMINI_API_KEY is not configured on the server."
                )

            raw_result = self.gemini_fallback.detect_document_and_fields(prepared_bytes, mime_type)
            provider_used = self.gemini_fallback.name

        normalized = sanitize_detection_payload(raw_result, orig_w, orig_h)
        normalized["provider_used"] = provider_used
        normalized["width"] = orig_w
        normalized["height"] = orig_h
        return normalized
