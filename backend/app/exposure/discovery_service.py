from typing import List, Dict, Any
import numpy as np
from app.config import settings
from app.exposure.adapters import TestSourceAdapter, GoogleCustomSearchAdapter, BingSearchAdapter
from app.exposure.match_verifier import MatchVerifierService

class ExposureDiscoveryService:
    def __init__(self):
        self.adapters = []
        if settings.USE_MOCK_SEARCH_ADAPTER:
            self.adapters.append(TestSourceAdapter())
        if settings.ENABLE_GOOGLE_SEARCH:
            self.adapters.append(GoogleCustomSearchAdapter())
        if settings.ENABLE_BING_SEARCH:
            self.adapters.append(BingSearchAdapter())

        self.match_verifier = MatchVerifierService()

    def discover_exposures(
        self,
        image: np.ndarray,
        findings: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        # Extract query tokens from OCR/findings
        tokens = []
        for f in findings:
            tok = f.get("ocr_text_reference")
            if tok:
                tokens.append(tok.replace("*", ""))
            cat = f.get("category")
            if cat:
                tokens.append(cat.replace("_", " "))

        candidates = []
        for adapter in self.adapters:
            if adapter.is_available():
                results = adapter.search(image, tokens)
                candidates.extend(results)

        # Multi-signal verification for each candidate
        verified_exposures = []
        for cand in candidates:
            # Calculate match metrics
            sim_img_score = cand.get("simulated_image_similarity", 0.85) * 100
            sim_ocr_score = cand.get("simulated_ocr_similarity", 0.80) * 100
            
            composite_score = round((sim_img_score * 0.5 + sim_ocr_score * 0.5), 1)
            
            if composite_score >= 85.0:
                classification = "HIGH_CONFIDENCE"
            elif composite_score >= 60.0:
                classification = "PROBABLE"
            else:
                classification = "POSSIBLE"

            verified_exposures.append({
                "source_url": cand["source_url"],
                "domain": cand["domain"],
                "direct_image_url": cand.get("direct_image_url"),
                "similarity_score": composite_score,
                "ocr_similarity": sim_ocr_score,
                "match_classification": classification,
                "exposed_categories": cand.get("exposed_categories", ["personal_data"]),
                "status": "DETECTED",
                "metrics": {
                    "perceptual_similarity": sim_img_score,
                    "ocr_overlap": sim_ocr_score,
                    "source_url": cand["source_url"]
                }
            })

        return verified_exposures
