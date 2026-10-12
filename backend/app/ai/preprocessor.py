import io
from typing import Tuple, Dict, Any
import numpy as np
from PIL import Image, ImageOps

class ImagePreprocessor:
    @staticmethod
    def load_image_from_bytes(image_bytes: bytes) -> Image.Image:
        image = Image.open(io.BytesIO(image_bytes))
        # Fix EXIF orientation if needed
        try:
            image = ImageOps.exif_transpose(image)
        except Exception:
            pass
        # Ensure RGB
        if image.mode != "RGB":
            image = image.convert("RGB")
        return image

    @staticmethod
    def to_cv2(pil_image: Image.Image) -> np.ndarray:
        # PIL (RGB) to OpenCV (BGR)
        rgb_array = np.array(pil_image)
        return rgb_array[:, :, ::-1].copy()

    @staticmethod
    def to_pil(cv_image: np.ndarray) -> Image.Image:
        # OpenCV (BGR) to PIL (RGB)
        rgb_array = cv_image[:, :, ::-1]
        return Image.fromarray(rgb_array)

    @staticmethod
    def get_image_metadata(pil_image: Image.Image) -> Dict[str, Any]:
        width, height = pil_image.size
        return {
            "width": width,
            "height": height,
            "format": pil_image.format or "PNG",
            "aspect_ratio": round(width / max(height, 1), 3),
            "total_pixels": width * height
        }
