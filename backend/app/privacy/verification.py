from app.privacy.anonymizer import AnonymizationEngine
from app.privacy.attack_simulator import PrivacyAttackSimulator
from app.privacy.reanalysis_loop import ReanalysisLoop

class VerificationService:
    def __init__(self):
        self.reanalysis_loop = ReanalysisLoop()

    def verify_protection(
        self,
        original_image,
        findings,
        method: str = "ADAPTIVE",
        strength: str = "HIGH"
    ):
        return self.reanalysis_loop.execute_loop(
            original_image=original_image,
            findings=findings,
            initial_method=method,
            initial_strength=strength
        )
