from typing import List, Dict, Any
import numpy as np

class QRScannerService:
    def scan_codes(self, image: np.ndarray) -> List[Dict[str, Any]]:
        results = []
        try:
            from pyzbar.pyzbar import decode
            from PIL import Image
            # pyzbar expects PIL Image or grayscale
            pil_img = Image.fromarray(image[:, :, ::-1])
            decoded_objects = decode(pil_img)
            
            for obj in decoded_objects:
                code_type = obj.type
                rect = obj.rect # Rect(left, top, width, height)
                raw_data = obj.data.decode("utf-8", errors="ignore")
                
                # Check if data contains sensitive link / payment / UPI / text
                is_payment = "upi://" in raw_data.lower() or "pay" in raw_data.lower()
                category = "qr_barcode"
                sub_category = "payment_qr" if is_payment else "general_qr"
                
                results.append({
                    "source": "pyzbar",
                    "category": category,
                    "sub_category": sub_category,
                    "type": code_type,
                    "confidence": 0.99,
                    "bbox": {
                        "x": rect.left,
                        "y": rect.top,
                        "width": rect.width,
                        "height": rect.height
                    },
                    "token_ref": f"{code_type}: {raw_data[:12]}..." if len(raw_data) > 12 else f"{code_type}: {raw_data}"
                })
        except Exception:
            # OpenCV QR Code fallback
            try:
                import cv2
                detector = cv2.QRCodeDetector()
                data, points, _ = detector.detectAndDecode(image)
                if points is not None and len(points) > 0:
                    pts = points[0]
                    x_min = int(min(pts[:, 0]))
                    y_min = int(min(pts[:, 1]))
                    x_max = int(max(pts[:, 0]))
                    y_max = int(max(pts[:, 1]))
                    results.append({
                        "source": "cv2_qr",
                        "category": "qr_barcode",
                        "sub_category": "qr_code",
                        "confidence": 0.95,
                        "bbox": {
                            "x": x_min,
                            "y": y_min,
                            "width": max(10, x_max - x_min),
                            "height": max(10, y_max - y_min)
                        },
                        "token_ref": f"QR: {data[:12]}..." if data else "QR Code"
                    })
            except Exception:
                pass

        return results
