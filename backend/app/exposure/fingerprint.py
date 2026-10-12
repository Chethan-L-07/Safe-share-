from typing import Dict, Any
from PIL import Image
import numpy as np

class ImageFingerprinter:
    """Computes perceptual hashes (pHash, dHash, aHash, wHash) using ImageHash."""

    @staticmethod
    def compute_fingerprint(image_input) -> Dict[str, str]:
        if isinstance(image_input, np.ndarray):
            # Convert OpenCV BGR to PIL RGB
            pil_img = Image.fromarray(image_input[:, :, ::-1])
        elif isinstance(image_input, Image.Image):
            pil_img = image_input
        else:
            raise ValueError("Input must be a PIL Image or numpy ndarray")

        try:
            import imagehash
            phash = str(imagehash.phash(pil_img))
            dhash = str(imagehash.dhash(pil_img))
            ahash = str(imagehash.average_hash(pil_img))
            whash = str(imagehash.whash(pil_img))
            return {
                "phash": phash,
                "dhash": dhash,
                "ahash": ahash,
                "whash": whash
            }
        except Exception:
            # Fallback simple 64-bit mean hash
            gray = pil_img.convert("L").resize((8, 8), Image.Resampling.LANCZOS)
            pixels = list(gray.getdata())
            avg = sum(pixels) / len(pixels)
            bits = "".join(["1" if p > avg else "0" for p in pixels])
            hex_str = f"{int(bits, 2):016x}"
            return {
                "phash": hex_str,
                "dhash": hex_str,
                "ahash": hex_str,
                "whash": hex_str
            }

    @staticmethod
    def hamming_distance(hash1_hex: str, hash2_hex: str) -> int:
        try:
            val1 = int(hash1_hex, 16)
            val2 = int(hash2_hex, 16)
            return bin(val1 ^ val2).count("1")
        except Exception:
            return 64
