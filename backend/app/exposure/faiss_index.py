from typing import List, Dict, Any, Tuple
import numpy as np

class LocalFAISSIndex:
    """FAISS-based vector index for searching similar candidate image embeddings."""

    def __init__(self, dimension: int = 512):
        self.dimension = dimension
        self.index = None
        self.metadata: List[Dict[str, Any]] = []
        self._init_index()

    def _init_index(self):
        try:
            import faiss
            self.index = faiss.IndexFlatIP(self.dimension)  # Inner product for normalized vectors = cosine sim
        except Exception:
            self.index = None

    def add_item(self, vector: np.ndarray, meta: Dict[str, Any]):
        vec = vector.reshape(1, -1).astype('float32')
        if self.index is not None:
            self.index.add(vec)
        self.metadata.append(meta)

    def search(self, query_vector: np.ndarray, top_k: int = 5) -> List[Tuple[Dict[str, Any], float]]:
        if not self.metadata:
            return []

        q_vec = query_vector.reshape(1, -1).astype('float32')

        if self.index is not None and self.index.ntotal > 0:
            k = min(top_k, self.index.ntotal)
            distances, indices = self.index.search(q_vec, k)
            results = []
            for dist, idx in zip(distances[0], indices[0]):
                if idx < len(self.metadata) and idx >= 0:
                    results.append((self.metadata[idx], float(dist)))
            return results
        
        # Fallback manual cosine search
        results = []
        for item in self.metadata:
            item_vec = item.get("vector")
            if item_vec is not None:
                sim = float(np.dot(q_vec[0], item_vec))
                results.append((item, sim))
        results.sort(key=lambda x: x[1], reverse=True)
        return results[:top_k]
