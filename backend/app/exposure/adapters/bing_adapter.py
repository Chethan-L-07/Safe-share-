from typing import List, Dict, Any
import numpy as np
import httpx
from urllib.parse import urlparse
from app.exposure.adapters.base_adapter import BaseExposureAdapter
from app.config import settings

class BingSearchAdapter(BaseExposureAdapter):
    @property
    def adapter_name(self) -> str:
        return "Bing Visual / Web Search Provider"

    def is_available(self) -> bool:
        return bool(settings.ENABLE_BING_SEARCH and settings.BING_API_KEY)

    def search(self, image: np.ndarray, query_tokens: List[str]) -> List[Dict[str, Any]]:
        if not self.is_available() or not query_tokens:
            return []

        query = " ".join(query_tokens[:3])
        endpoint = "https://api.bing.microsoft.com/v7.0/search"
        headers = {"Ocp-Apim-Subscription-Key": settings.BING_API_KEY}
        params = {"q": query, "count": 5}

        results = []
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.get(endpoint, headers=headers, params=params)
                if resp.status_code == 200:
                    data = resp.json()
                    pages = data.get("webPages", {}).get("value", [])
                    for page in pages:
                        link = page.get("url", "")
                        results.append({
                            "source_url": link,
                            "domain": urlparse(link).netloc,
                            "direct_image_url": None,
                            "snippet": page.get("snippet", ""),
                            "exposed_categories": ["public_web_text"],
                            "simulated_image_similarity": 0.82,
                            "simulated_ocr_similarity": 0.78
                        })
        except Exception:
            pass
        return results
