from typing import List, Dict, Any
import numpy as np
import httpx
from urllib.parse import urlparse
from app.exposure.adapters.base_adapter import BaseExposureAdapter
from app.config import settings

class GoogleCustomSearchAdapter(BaseExposureAdapter):
    @property
    def adapter_name(self) -> str:
        return "Google Custom Search Provider"

    def is_available(self) -> bool:
        return bool(settings.ENABLE_GOOGLE_SEARCH and settings.GOOGLE_API_KEY and settings.GOOGLE_SEARCH_CX)

    def search(self, image: np.ndarray, query_tokens: List[str]) -> List[Dict[str, Any]]:
        if not self.is_available() or not query_tokens:
            return []

        query = " ".join(query_tokens[:3])
        url = "https://www.googleapis.com/customsearch/v1"
        params = {
            "key": settings.GOOGLE_API_KEY,
            "cx": settings.GOOGLE_SEARCH_CX,
            "q": query,
            "num": 5
        }

        results = []
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.get(url, params=params)
                if resp.status_code == 200:
                    data = resp.json()
                    items = data.get("items", [])
                    for item in items:
                        link = item.get("link", "")
                        domain = urlparse(link).netloc
                        pagemap = item.get("pagemap", {})
                        cse_image = pagemap.get("cse_image", [{}])[0].get("src") if pagemap.get("cse_image") else None
                        
                        results.append({
                            "source_url": link,
                            "domain": domain,
                            "direct_image_url": cse_image,
                            "snippet": item.get("snippet", ""),
                            "exposed_categories": ["public_web_text"],
                            "simulated_image_similarity": 0.85,
                            "simulated_ocr_similarity": 0.80
                        })
        except Exception:
            pass
        return results
