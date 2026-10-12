from typing import Protocol, List, Dict, Any
import numpy as np

class Anonymizer(Protocol):
    def apply_protection(
        self,
        image: np.ndarray,
        regions: List[Dict[str, Any]],
        default_method: str = "ADAPTIVE",
        strength: str = "HIGH"
    ) -> np.ndarray: ...

class AttackSimulator(Protocol):
    def run_attacks(self, image: np.ndarray) -> List[Dict[str, Any]]: ...

class ReanalysisLoop(Protocol):
    def execute_loop(
        self,
        original_image: np.ndarray,
        findings_to_protect: List[Dict[str, Any]],
        max_iterations: int = 3
    ) -> Dict[str, Any]: ...
