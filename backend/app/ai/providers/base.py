from abc import ABC, abstractmethod
from typing import Dict, Any


class VisionAIProvider(ABC):
    """Abstract swappable interface for document classification + PII detection."""

    name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if credentials are available for this provider."""

    @abstractmethod
    def detect_document_and_fields(self, image_bytes: bytes, mime_type: str) -> Dict[str, Any]:
        """Run a single vision call to classify document type and extract sensitive fields."""
