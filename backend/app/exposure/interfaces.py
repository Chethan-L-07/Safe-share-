from typing import Protocol, List, Dict, Any
import numpy as np

class ImageFingerprint(Protocol):
    phash: str
    dhash: str
    ahash: str

class ExposureCandidate(Protocol):
    source_url: str
    domain: str
    direct_image_url: str
    thumbnail_url: str
    snippet: str

class ExposureSearchAdapter(Protocol):
    adapter_name: str
    def is_available(self) -> bool: ...
    def search(self, image: np.ndarray, text_queries: List[str]) -> List[Dict[str, Any]]: ...

class MatchVerifier(Protocol):
    def verify(
        self,
        original_image: np.ndarray,
        candidate_image_bytes: bytes,
        original_ocr_tokens: List[str],
        candidate_text: str
    ) -> Dict[str, Any]: ...
