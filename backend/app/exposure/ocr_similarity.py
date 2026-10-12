import re
from typing import List, Set

class OCRSimilarityCalculator:
    """Calculates text overlap and lexical similarity between candidate snippets and detected OCR."""

    @staticmethod
    def tokenize(text: str) -> Set[str]:
        words = re.findall(r'\b[a-zA-Z0-9_]{3,}\b', text.lower())
        return set(words)

    @classmethod
    def jaccard_similarity(cls, text1: str, text2: str) -> float:
        set1 = cls.tokenize(text1)
        set2 = cls.tokenize(text2)
        if not set1 or not set2:
            return 0.0
        intersection = len(set1.intersection(set2))
        union = len(set1.union(set2))
        return float(intersection / max(union, 1))

    @staticmethod
    def token_containment(detected_tokens: List[str], candidate_text: str) -> float:
        if not detected_tokens or not candidate_text:
            return 0.0
        candidate_lower = candidate_text.lower()
        matched = sum(1 for tok in detected_tokens if tok.lower() in candidate_lower)
        return float(matched / len(detected_tokens))
