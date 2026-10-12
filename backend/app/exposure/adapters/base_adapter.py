from abc import ABC, abstractmethod
from typing import List, Dict, Any
import numpy as np

class BaseExposureAdapter(ABC):
    @property
    @abstractmethod
    def adapter_name(self) -> str:
        pass

    @abstractmethod
    def is_available(self) -> bool:
        pass

    @abstractmethod
    def search(self, image: np.ndarray, query_tokens: List[str]) -> List[Dict[str, Any]]:
        """Returns list of raw candidate results: source_url, domain, direct_image_url, snippet."""
        pass
