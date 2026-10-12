from typing import List, Dict, Any
import numpy as np
import cv2

class PrivacyAttackSimulator:
    """Defensive transformations applied to verify if protected data can be recovered."""

    def generate_attack_variants(self, protected_image: np.ndarray) -> List[Dict[str, Any]]:
        variants = []

        # Attack 1: Upscaling & Sharpening (Unsharp Mask)
        try:
            h, w = protected_image.shape[:2]
            upscaled = cv2.resize(protected_image, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC)
            gaussian = cv2.GaussianBlur(upscaled, (0, 0), 2.0)
            sharpened = cv2.addWeighted(upscaled, 1.5, gaussian, -0.5, 0)
            # Downscale back
            res_sharp = cv2.resize(sharpened, (w, h), interpolation=cv2.INTER_AREA)
            variants.append({
                "attack_name": "UPSCALING_SHARPENING",
                "description": "2x bicubic upscale + unsharp mask filter to recover blurred edges/text",
                "image": res_sharp
            })
        except Exception:
            pass

        # Attack 2: High Contrast Boost & CLAHE
        try:
            lab = cv2.cvtColor(protected_image, cv2.COLOR_BGR2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
            cl = clahe.apply(l)
            limg = cv2.merge((cl, a, b))
            contrast_boosted = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
            variants.append({
                "attack_name": "CLAHE_CONTRAST_ENHANCEMENT",
                "description": "Adaptive histogram equalization (CLAHE) to reveal low-contrast artifacts",
                "image": contrast_boosted
            })
        except Exception:
            pass

        # Attack 3: Severe JPEG Lossy Compression Artifacts
        try:
            encode_param = [int(cv2.IMWRITE_JPEG_QUALITY), 35]
            _, encimg = cv2.imencode('.jpg', protected_image, encode_param)
            recompressed = cv2.imdecode(encimg, 1)
            variants.append({
                "attack_name": "LOSSY_RECOMPRESSION",
                "description": "Simulation of harsh 35% JPEG compression artifacts and block reconstruction",
                "image": recompressed
            })
        except Exception:
            pass

        # Attack 4: Edge Detection & Morphological Thresholding
        try:
            gray = cv2.cvtColor(protected_image, cv2.COLOR_BGR2GRAY)
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
            grad = cv2.morphologyEx(gray, cv2.MORPH_GRADIENT, kernel)
            _, thresh = cv2.threshold(grad, 50, 255, cv2.THRESH_BINARY)
            edge_img = cv2.cvtColor(thresh, cv2.COLOR_GRAY2BGR)
            variants.append({
                "attack_name": "MORPHOLOGICAL_EDGE_RECOVERY",
                "description": "Gradient morphological edge reconstruction to extract residual boundaries",
                "image": edge_img
            })
        except Exception:
            pass

        return variants
