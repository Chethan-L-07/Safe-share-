import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def generate_sample_privacy_test_image(output_path="sample_id_privacy_test.png"):
    # 800x600 test card image
    img = Image.new("RGB", (800, 520), color=(240, 244, 248))
    draw = ImageDraw.Draw(img)

    # Draw ID Card Outer Boundary
    draw.rectangle([60, 40, 740, 480], fill=(255, 255, 255), outline=(30, 41, 59), width=2)
    
    # ID Header
    draw.rectangle([60, 40, 740, 100], fill=(15, 23, 42))
    draw.text((80, 55), "NATIONAL IDENTITY & ACCESS CARD", fill=(255, 255, 255))
    draw.text((80, 75), "GOVERNMENT OF SAMPLE JURISDICTION", fill=(148, 163, 184))

    # Face Photo Placeholder Region
    draw.rectangle([90, 130, 250, 310], fill=(226, 232, 240), outline=(203, 213, 225), width=2)
    draw.ellipse([140, 160, 200, 220], fill=(203, 213, 225)) # Head
    draw.ellipse([110, 230, 230, 320], fill=(148, 163, 184)) # Torso
    draw.text((120, 290), "[FACE PHOTO]", fill=(71, 85, 105))

    # Identity Details
    draw.text((280, 130), "Full Name: ALEX MORGAN D'SOUZA", fill=(15, 23, 42))
    draw.text((280, 165), "Unique ID No: 4821 9823 1042", fill=(15, 23, 42))
    draw.text((280, 200), "PAN / Tax ID: ABCDE1234F", fill=(15, 23, 42))
    draw.text((280, 235), "Contact Phone: +91 9876543210", fill=(15, 23, 42))
    draw.text((280, 270), "Personal Email: alex.morgan@samplemail.org", fill=(15, 23, 42))
    draw.text((280, 305), "Vehicle Plate: KA-01-AB-1234", fill=(15, 23, 42))
    draw.text((280, 340), "Residential: 42, Silicon Enclave, Tech Park Road", fill=(71, 85, 105))

    # Simulated QR Code Block
    draw.rectangle([600, 130, 710, 240], fill=(255, 255, 255), outline=(0, 0, 0), width=2)
    # Simple grid pattern inside QR block
    for i in range(610, 700, 10):
        for j in range(140, 230, 10):
            if (i + j) % 20 == 0:
                draw.rectangle([i, j, i+8, j+8], fill=(0, 0, 0))
    draw.text((615, 245), "SCAN QR", fill=(100, 116, 139))

    # Card Footer / Barcode strip
    draw.rectangle([80, 400, 720, 450], fill=(241, 245, 249), outline=(226, 232, 240))
    for x in range(100, 700, 6):
        w = 2 if x % 12 == 0 else 4
        draw.line([x, 410, x, 440], fill=(15, 23, 42), width=w)

    os.makedirs(os.path.dirname(output_path) if os.path.dirname(output_path) else ".", exist_ok=True)
    img.save(output_path)
    print(f"Sample test image generated at: {output_path}")

if __name__ == "__main__":
    generate_sample_privacy_test_image("sample_id_privacy_test.png")
