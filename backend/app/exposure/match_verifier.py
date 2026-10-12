from typing import Dict, Any, List
import numpy as np
from app.exposure.fingerprint import ImageFingerprinter
from app.exposure.embedding import VisualEmbeddingService
from app.exposure.ocr_similarity import OCRSimilarityCalculator

class MatchVerifierService:
    def __init__(self):
        self.embedding_service = VisualEmbeddingService()
        self.ocr_sim = OCRSimilarityCalculator()

    def verify_candidate_match(
        self,
        original_image: np.ndarray,
        candidate_image: np.ndarray,
        original_ocr_tokens: List[str],
        candidate_page_text: str,
        source_url: str
    ) -> Dict[str, Any]:
        # 1. Perceptual Hash similarity
        orig_fp = ImageFingerprinter.compute_fingerprint(original_image)
        cand_fp = ImageFingerprinter.compute_fingerprint(candidate_image)
        ham_dist = ImageFingerprinter.hamming_distance(orig_fp["phash"], cand_fp["phash"])
        phash_sim = max(0.0, 1.0 - (ham_dist / 32.0))

        # 2. Visual Embedding Cosine Similarity
        orig_vec = self.embedding_service.extract_embedding(original_image)
        cand_vec = self.embedding_service.extract_embedding(candidate_image)
        embed_sim = self.embedding_service.cosine_similarity(orig_vec, cand_vec)

        # 3. OCR Text Similarity
        ocr_overlap = self.ocr_sim.token_containment(original_ocr_tokens, candidate_page_text)

        # Composite match formula (weights: 40% pHash, 40% Visual Embedding, 20% Text)
        composite_score = (phash_sim * 0.40 + embed_sim * 0.40 + ocr_overlap * 0.20) * 100.0

        if composite_score >= 80.0:
            classification = "HIGH_CONFIDENCE"
        elif composite_score >= 50.0:
            classification = "PROBABLE"
        else:
            classification = "POSSIBLE"

        return {
            "similarity_score": round(composite_score, 1),
            "match_classification": classification,
            "metrics": {
                "perceptual_hash_similarity": round(phash_sim * 100, 1),
                "hamming_distance": ham_dist,
                "visual_embedding_similarity": round(embed_sim * 100, 1),
                "ocr_overlap_percentage": round(ocr_overlap * 100, 1),
                "source_url": source_url,
                "verified_signal_count": sum([1 for s in [phash_sim > 0.7, embed_sim > 0.7, ocr_overlap > 0.3] if s])
            }
        }
