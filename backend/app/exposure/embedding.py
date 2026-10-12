from typing import List, Optional
import numpy as np
import cv2

class VisualEmbeddingService:
    """Generates normalized visual feature embeddings for similarity matching."""

    def __init__(self, dimension: int = 512):
        self.dimension = dimension

    def extract_embedding(self, image: np.ndarray) -> np.ndarray:
        try:
            # Color histogram + spatial pyramid feature vector (fast & deterministic fallback)
            resized = cv2.resize(image, (128, 128))
            hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV)
            
            hist_h = cv2.calcHist([hsv], [0], None, [180], [0, 180]).flatten()
            hist_s = cv2.calcHist([hsv], [1], None, [256], [0, 256]).flatten()
            hist_v = cv2.calcHist([hsv], [2], None, [76], [0, 256]).flatten()
            
            raw_vec = np.concatenate([hist_h, hist_s, hist_v])[:self.dimension]
            if len(raw_vec) < self.dimension:
                raw_vec = np.pad(raw_vec, (0, self.dimension - len(raw_vec)))
                
            norm = np.linalg.norm(raw_vec)
            if norm > 0:
                normalized_vec = raw_vec / norm
            else:
                normalized_vec = raw_vec
            return normalized_vec.astype('float32')
        except Exception:
            vec = np.zeros(self.dimension, dtype='float32')
            vec[0] = 1.0
            return vec

    @staticmethod
    def cosine_similarity(vec1: np.ndarray, vec2: np.ndarray) -> float:
        dot = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        if norm1 > 0 and norm2 > 0:
            return float(max(0.0, min(1.0, dot / (norm1 * norm2))))
        return 0.0
