import hashlib
import json
from typing import Dict, Any

class EvidenceIntegrityHasher:
    @staticmethod
    def calculate_package_hash(payload: Dict[str, Any]) -> str:
        """Computes deterministic SHA-256 digest over normalized JSON payload."""
        canonical_json = json.dumps(payload, sort_keys=True, separators=(',', ':')).encode('utf-8')
        return hashlib.sha256(canonical_json).hexdigest()
