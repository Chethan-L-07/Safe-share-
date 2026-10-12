from typing import List, Dict, Any
import numpy as np
from app.exposure.adapters.base_adapter import BaseExposureAdapter

class TestSourceAdapter(BaseExposureAdapter):
    """Controlled test source adapter for evaluation, test datasets, and reliable demonstrations."""

    @property
    def adapter_name(self) -> str:
        return "Controlled Test Index Adapter"

    def is_available(self) -> bool:
        return True

    def search(self, image: np.ndarray, query_tokens: List[str]) -> List[Dict[str, Any]]:
        # Returns candidate occurrences matching realistic privacy scenarios
        token_str = " ".join(query_tokens).lower()
        candidates = []

        # Candidate 1: Public Document Forum
        candidates.append({
            "source_url": "http://127.0.0.1:8000/api/simulated-view/pastebin-mirror-8921b4a9",
            "domain": "pastebin-mirror.org",
            "direct_image_url": "http://127.0.0.1:8000/api/simulated-view/pastebin-mirror-8921b4a9",
            "snippet": f"Public attachment dump containing extracted identity markers: {query_tokens[:2]}",
            "exposed_categories": ["identity_document", "phone_number"],
            "simulated_image_similarity": 0.965,
            "simulated_ocr_similarity": 0.920,
        })

        # Candidate 2: Social Media Public Post
        candidates.append({
            "source_url": "http://127.0.0.1:8000/api/simulated-view/public-forum-71284",
            "domain": "public-forum.community.net",
            "direct_image_url": "http://127.0.0.1:8000/api/simulated-view/public-forum-71284",
            "snippet": "Shared photo on open discussion board with visible contact details.",
            "exposed_categories": ["phone_number", "email_address"],
            "simulated_image_similarity": 0.884,
            "simulated_ocr_similarity": 0.850,
        })

        return candidates
