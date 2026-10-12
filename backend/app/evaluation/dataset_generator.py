import os
import random
import json
from typing import List, Dict, Any, Tuple
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

class SyntheticPIIDatasetGenerator:
    """Generates synthetic document images with ground-truth PII annotations and realistic perturbations."""

    FIRST_NAMES = ["Aarav", "Rohan", "Vikram", "Aditya", "Priya", "Sneha", "Kavya", "Ananya", "David", "Alex", "Michael", "Rahul"]
    LAST_NAMES = ["Sharma", "Verma", "Patel", "Iyer", "Rao", "Reddy", "Deshmukh", "Mukherjee", "Singh", "Miller", "Kumar", "D'Souza"]
    CITIES = ["Bengaluru", "Mumbai", "New Delhi", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad"]
    STREETS = ["MG Road", "Outer Ring Road", "Indiranagar 100ft Rd", "Tech Park Avenue", "Silicon Heights", "Palm Grove", "Green Glen Layout"]

    def __init__(self, output_dir: str = "./storage/benchmark_dataset"):
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)

    def generate_batch(self, count: int = 10, add_noise: bool = True) -> List[Dict[str, Any]]:
        manifest = []
        for i in range(1, count + 1):
            doc_type = i % 4
            if doc_type == 0:
                record = self.create_national_id_card(f"synth_id_{i:03d}", add_noise=add_noise)
            elif doc_type == 1:
                record = self.create_bus_pass_application(f"synth_pass_{i:03d}", add_noise=add_noise)
            elif doc_type == 2:
                record = self.create_tax_pan_card(f"synth_tax_{i:03d}", add_noise=add_noise)
            else:
                record = self.create_academic_admission_form(f"synth_acad_{i:03d}", add_noise=add_noise)
            manifest.append(record)
        return manifest

    def create_national_id_card(self, doc_id: str, add_noise: bool = True) -> Dict[str, Any]:
        width, height = 800, 520
        img = Image.new("RGB", (width, height), color=(245, 247, 250))
        draw = ImageDraw.Draw(img)
        font = ImageFont.load_default()

        # Document Outline
        draw.rectangle([40, 30, 760, 490], fill=(255, 255, 255), outline=(30, 41, 59), width=2)
        # Header banner
        draw.rectangle([40, 30, 760, 95], fill=(15, 23, 42))

        pii_items = []
        non_pii_items = []

        # Non-PII Header
        h_text = "NATIONAL CITIZEN IDENTIFICATION CARD"
        draw.text((60, 45), h_text, fill=(255, 255, 255), font=font)
        non_pii_items.append({"category": "header", "text": h_text, "bbox": {"x": 60, "y": 45, "width": 260, "height": 18}})

        sub_h = "GOVERNMENT OF SAMPLE JURISDICTION • OFFICIAL RECORD"
        draw.text((60, 70), sub_h, fill=(148, 163, 184), font=font)
        non_pii_items.append({"category": "header", "text": sub_h, "bbox": {"x": 60, "y": 70, "width": 320, "height": 16}})

        # Portrait Photo Box
        photo_box = [70, 130, 230, 320]
        draw.rectangle(photo_box, fill=(226, 232, 240), outline=(203, 213, 225), width=2)
        draw.ellipse([110, 160, 190, 240], fill=(203, 213, 225))
        draw.ellipse([90, 240, 210, 330], fill=(148, 163, 184))
        draw.text((105, 300), "[ID PHOTO]", fill=(71, 85, 105), font=font)
        pii_items.append({
            "category": "face",
            "text": "[PHOTO]",
            "bbox": {"x": 70, "y": 130, "width": 160, "height": 190}
        })

        # Generate Fake PII
        first = random.choice(self.FIRST_NAMES)
        last = random.choice(self.LAST_NAMES)
        full_name = f"{first} {last}"
        phone = f"+91 {random.randint(60000, 99999)} {random.randint(10000, 99999)}"
        aadhaar = f"{random.randint(1000, 9999)} {random.randint(1000, 9999)} {random.randint(1000, 9999)}"
        pan = f"ABCDE{random.randint(1000, 9999)}{random.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}"
        email = f"{first.lower()}.{last.lower()}@samplemail.org"
        plate = f"KA-01-AB-{random.randint(1000, 9999)}"
        address = f"No. {random.randint(1, 99)}, {random.choice(self.STREETS)}, {random.choice(self.CITIES)}"

        # Draw Field Lines
        y_cursor = 130
        fields = [
            ("Full Name:", full_name, "personal_name"),
            ("National ID:", aadhaar, "aadhaar_number"),
            ("Income Tax ID:", pan, "pan_number"),
            ("Contact Mobile:", phone, "phone_number"),
            ("Personal Email:", email, "email_address"),
            ("Vehicle Reg:", plate, "vehicle_plate"),
            ("Residential:", address, "address_location"),
        ]

        for label, val, cat in fields:
            draw.text((260, y_cursor), label, fill=(71, 85, 105), font=font)
            non_pii_items.append({
                "category": "label",
                "text": label,
                "bbox": {"x": 260, "y": y_cursor, "width": 110, "height": 16}
            })

            # Ground truth value bbox
            v_box = draw.textbbox((380, y_cursor), val, font=font)
            vw = max(80, v_box[2] - v_box[0])
            vh = max(16, v_box[3] - v_box[1] + 4)
            draw.text((380, y_cursor), val, fill=(15, 23, 42), font=font)
            pii_items.append({
                "category": cat,
                "text": val,
                "bbox": {"x": 380, "y": y_cursor, "width": vw, "height": vh}
            })
            y_cursor += 36

        # QR Code Placeholder
        qr_x, qr_y, qr_size = 630, 130, 100
        draw.rectangle([qr_x, qr_y, qr_x + qr_size, qr_y + qr_size], fill=(255, 255, 255), outline=(0, 0, 0), width=2)
        for qx in range(qr_x + 8, qr_x + qr_size - 8, 12):
            for qy in range(qr_y + 8, qr_y + qr_size - 8, 12):
                if (qx + qy) % 24 == 0:
                    draw.rectangle([qx, qy, qx + 8, qy + 8], fill=(0, 0, 0))
        pii_items.append({
            "category": "qr_barcode",
            "text": "QR_ENCODED_DATA",
            "bbox": {"x": qr_x, "y": qr_y, "width": qr_size, "height": qr_size}
        })

        # Document Footer Notice (Non-PII)
        footer_txt = "Official identification credential issued under statutory digital privacy protocol. Unauthorized duplication prohibited."
        draw.text((60, 465), footer_txt, fill=(148, 163, 184), font=font)
        non_pii_items.append({"category": "disclaimer", "text": footer_txt, "bbox": {"x": 60, "y": 465, "width": 600, "height": 16}})

        # Perturbations: Noise & subtle blur
        if add_noise:
            img = self._apply_realistic_perturbations(img)

        # Save Image & Ground Truth JSON
        img_path = os.path.join(self.output_dir, f"{doc_id}.png")
        json_path = os.path.join(self.output_dir, f"{doc_id}_annotation.json")
        img.save(img_path)

        record = {
            "doc_id": doc_id,
            "image_path": img_path,
            "annotation_path": json_path,
            "doc_type": "NATIONAL_ID",
            "width": width,
            "height": height,
            "pii_items": pii_items,
            "non_pii_items": non_pii_items,
            "total_pii": len(pii_items),
            "total_non_pii": len(non_pii_items)
        }
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(record, f, indent=2)

        return record

    def create_bus_pass_application(self, doc_id: str, add_noise: bool = True) -> Dict[str, Any]:
        width, height = 800, 640
        img = Image.new("RGB", (width, height), color=(252, 252, 252))
        draw = ImageDraw.Draw(img)
        font = ImageFont.load_default()

        draw.rectangle([30, 20, 770, 620], fill=(255, 255, 255), outline=(15, 23, 42), width=1)
        pii_items = []
        non_pii_items = []

        # Form Header
        title = "BANGALORE METROPOLITAN TRANSPORT CORPORATION"
        draw.text((180, 35), title, fill=(15, 23, 42), font=font)
        non_pii_items.append({"category": "header", "text": title, "bbox": {"x": 180, "y": 35, "width": 380, "height": 18}})

        subtitle = "STUDENTS CONCESSION BUS PASS APPLICATION FORM (2026-27)"
        draw.text((190, 58), subtitle, fill=(71, 85, 105), font=font)
        non_pii_items.append({"category": "header", "text": subtitle, "bbox": {"x": 190, "y": 58, "width": 400, "height": 16}})

        # Passport Photo box
        draw.rectangle([610, 85, 740, 240], fill=(240, 244, 248), outline=(203, 213, 225), width=2)
        draw.ellipse([645, 115, 705, 175], fill=(203, 213, 225))
        draw.ellipse([630, 175, 720, 245], fill=(148, 163, 184))
        draw.text((635, 220), "[STUDENT PHOTO]", fill=(71, 85, 105), font=font)
        pii_items.append({"category": "face", "text": "[PHOTO]", "bbox": {"x": 610, "y": 85, "width": 130, "height": 155}})

        # PII fields
        first = random.choice(self.FIRST_NAMES)
        last = random.choice(self.LAST_NAMES)
        full_name = f"{first} {last}"
        sats_no = f"{random.randint(100000000, 999999999)}"
        dob = f"{random.randint(1, 28):02d}/{random.randint(1, 12):02d}/200{random.randint(3, 7)}"
        phone = f"+91 {random.randint(60000, 99999)} {random.randint(10000, 99999)}"
        usn = f"1BY24AI{random.randint(10, 99):02d}"
        addr = f"{random.randint(10, 250)}, {random.choice(self.STREETS)}, {random.choice(self.CITIES)}"

        y = 100
        fields = [
            ("Student Full Name:", full_name, "personal_name"),
            ("SATS Unique Number:", sats_no, "identity_number"),
            ("Date of Birth (DD/MM/YYYY):", dob, "personal_data"),
            ("Contact Phone Number:", phone, "phone_number"),
            ("Institutional USN / Reg:", usn, "identity_number"),
            ("Permanent Residence Address:", addr, "address_location"),
            ("Guardian / Father Name:", f"Mr. {random.choice(self.FIRST_NAMES)} {last}", "personal_name"),
        ]

        for label, val, cat in fields:
            draw.text((60, y), label, fill=(100, 116, 139), font=font)
            non_pii_items.append({"category": "label", "text": label, "bbox": {"x": 60, "y": y, "width": 180, "height": 16}})

            draw.text((270, y), val, fill=(15, 23, 42), font=font)
            v_box = draw.textbbox((270, y), val, font=font)
            vw = max(70, v_box[2] - v_box[0])
            vh = max(16, v_box[3] - v_box[1] + 4)
            pii_items.append({"category": cat, "text": val, "bbox": {"x": 270, "y": y, "width": vw, "height": vh}})
            y += 42

        # Signature Line
        draw.line([100, 540, 280, 540], fill=(15, 23, 42), width=1)
        draw.text((120, 550), "Signature of Applicant", fill=(71, 85, 105), font=font)
        pii_items.append({"category": "signature", "text": "SIGNATURE", "bbox": {"x": 100, "y": 510, "width": 180, "height": 45}})

        draw.line([500, 540, 680, 540], fill=(15, 23, 42), width=1)
        draw.text((520, 550), "Principal / Seal of Institution", fill=(71, 85, 105), font=font)
        non_pii_items.append({"category": "seal_label", "text": "Principal Seal", "bbox": {"x": 500, "y": 540, "width": 180, "height": 20}})

        if add_noise:
            img = self._apply_realistic_perturbations(img)

        img_path = os.path.join(self.output_dir, f"{doc_id}.png")
        json_path = os.path.join(self.output_dir, f"{doc_id}_annotation.json")
        img.save(img_path)

        record = {
            "doc_id": doc_id,
            "image_path": img_path,
            "annotation_path": json_path,
            "doc_type": "BUS_PASS_APPLICATION",
            "width": width,
            "height": height,
            "pii_items": pii_items,
            "non_pii_items": non_pii_items,
            "total_pii": len(pii_items),
            "total_non_pii": len(non_pii_items)
        }
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(record, f, indent=2)

        return record

    def create_tax_pan_card(self, doc_id: str, add_noise: bool = True) -> Dict[str, Any]:
        width, height = 750, 480
        img = Image.new("RGB", (width, height), color=(235, 245, 255))
        draw = ImageDraw.Draw(img)
        font = ImageFont.load_default()

        # Border
        draw.rectangle([30, 25, 720, 455], fill=(250, 253, 255), outline=(59, 130, 246), width=2)
        pii_items = []
        non_pii_items = []

        # Header
        h_title = "INCOME TAX DEPARTMENT • GOVT OF INDIA"
        draw.text((220, 45), h_title, fill=(30, 58, 138), font=font)
        non_pii_items.append({"category": "header", "text": h_title, "bbox": {"x": 220, "y": 45, "width": 320, "height": 18}})

        h_sub = "PERMANENT ACCOUNT NUMBER CARD"
        draw.text((250, 70), h_sub, fill=(71, 85, 105), font=font)
        non_pii_items.append({"category": "header", "text": h_sub, "bbox": {"x": 250, "y": 70, "width": 260, "height": 16}})

        # Photo Box
        draw.rectangle([60, 110, 200, 280], fill=(224, 231, 255), outline=(147, 197, 253), width=2)
        draw.text((95, 250), "[PHOTO]", fill=(71, 85, 105), font=font)
        pii_items.append({"category": "face", "text": "[PHOTO]", "bbox": {"x": 60, "y": 110, "width": 140, "height": 170}})

        first = random.choice(self.FIRST_NAMES)
        last = random.choice(self.LAST_NAMES)
        name = f"{first} {last}"
        father = f"{random.choice(self.FIRST_NAMES)} {last}"
        dob = f"{random.randint(1, 28):02d}/{random.randint(1, 12):02d}/19{random.randint(80, 99)}"
        pan = f"ABCDE{random.randint(1000, 9999)}{random.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}"

        draw.text((240, 115), "Name:", fill=(100, 116, 139), font=font)
        draw.text((360, 115), name, fill=(15, 23, 42), font=font)
        pii_items.append({"category": "personal_name", "text": name, "bbox": {"x": 360, "y": 115, "width": 160, "height": 18}})

        draw.text((240, 155), "Father's Name:", fill=(100, 116, 139), font=font)
        draw.text((360, 155), father, fill=(15, 23, 42), font=font)
        pii_items.append({"category": "personal_name", "text": father, "bbox": {"x": 360, "y": 155, "width": 160, "height": 18}})

        draw.text((240, 195), "Date of Birth:", fill=(100, 116, 139), font=font)
        draw.text((360, 195), dob, fill=(15, 23, 42), font=font)
        pii_items.append({"category": "personal_data", "text": dob, "bbox": {"x": 360, "y": 195, "width": 100, "height": 18}})

        draw.text((240, 245), "PAN Number:", fill=(30, 58, 138), font=font)
        draw.text((360, 245), pan, fill=(15, 23, 42), font=font)
        pii_items.append({"category": "pan_number", "text": pan, "bbox": {"x": 360, "y": 245, "width": 120, "height": 22}})

        # Signature
        draw.rectangle([60, 310, 200, 370], fill=(255, 255, 255), outline=(203, 213, 225), width=1)
        draw.text((85, 335), "Signature", fill=(30, 41, 59), font=font)
        pii_items.append({"category": "signature", "text": "SIGNATURE", "bbox": {"x": 60, "y": 310, "width": 140, "height": 60}})

        if add_noise:
            img = self._apply_realistic_perturbations(img)

        img_path = os.path.join(self.output_dir, f"{doc_id}.png")
        json_path = os.path.join(self.output_dir, f"{doc_id}_annotation.json")
        img.save(img_path)

        record = {
            "doc_id": doc_id,
            "image_path": img_path,
            "annotation_path": json_path,
            "doc_type": "PAN_TAX_CARD",
            "width": width,
            "height": height,
            "pii_items": pii_items,
            "non_pii_items": non_pii_items,
            "total_pii": len(pii_items),
            "total_non_pii": len(non_pii_items)
        }
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(record, f, indent=2)

        return record

    def create_academic_admission_form(self, doc_id: str, add_noise: bool = True) -> Dict[str, Any]:
        width, height = 800, 580
        img = Image.new("RGB", (width, height), color=(255, 255, 255))
        draw = ImageDraw.Draw(img)
        font = ImageFont.load_default()

        draw.rectangle([25, 20, 775, 560], fill=(255, 255, 255), outline=(15, 23, 42), width=1)
        pii_items = []
        non_pii_items = []

        h1 = "DEPARTMENT OF ARTIFICIAL INTELLIGENCE & MACHINE LEARNING"
        draw.text((150, 40), h1, fill=(15, 23, 42), font=font)
        non_pii_items.append({"category": "header", "text": h1, "bbox": {"x": 150, "y": 40, "width": 450, "height": 18}})

        h2 = "BMS INSTITUTE OF TECHNOLOGY AND MANAGEMENT • ENROLLMENT"
        draw.text((170, 65), h2, fill=(71, 85, 105), font=font)
        non_pii_items.append({"category": "header", "text": h2, "bbox": {"x": 170, "y": 65, "width": 430, "height": 16}})

        first = random.choice(self.FIRST_NAMES)
        last = random.choice(self.LAST_NAMES)
        name = f"{first} {last}"
        usn = f"1BY24AI{random.randint(10, 99):02d}"
        phone = f"+91 {random.randint(60000, 99999)} {random.randint(10000, 99999)}"
        email = f"{first.lower()}.{last.lower()}@bmsit.in"
        addr = f"{random.randint(10, 99)}, {random.choice(self.STREETS)}, {random.choice(self.CITIES)}"

        y = 110
        fields = [
            ("Candidate Full Name:", name, "personal_name"),
            ("University Seat Number (USN):", usn, "identity_number"),
            ("Registered Mobile Number:", phone, "phone_number"),
            ("Institutional Email Address:", email, "email_address"),
            ("Local Guardian Address:", addr, "address_location"),
        ]

        for label, val, cat in fields:
            draw.text((60, y), label, fill=(100, 116, 139), font=font)
            non_pii_items.append({"category": "label", "text": label, "bbox": {"x": 60, "y": y, "width": 220, "height": 16}})

            draw.text((300, y), val, fill=(15, 23, 42), font=font)
            v_box = draw.textbbox((300, y), val, font=font)
            vw = max(80, v_box[2] - v_box[0])
            vh = max(16, v_box[3] - v_box[1] + 4)
            pii_items.append({"category": cat, "text": val, "bbox": {"x": 300, "y": y, "width": vw, "height": vh}})
            y += 45

        notice = "All personal credentials submitted are protected under institutional privacy policy and DPDP Act."
        draw.text((60, 500), notice, fill=(148, 163, 184), font=font)
        non_pii_items.append({"category": "notice", "text": notice, "bbox": {"x": 60, "y": 500, "width": 550, "height": 16}})

        if add_noise:
            img = self._apply_realistic_perturbations(img)

        img_path = os.path.join(self.output_dir, f"{doc_id}.png")
        json_path = os.path.join(self.output_dir, f"{doc_id}_annotation.json")
        img.save(img_path)

        record = {
            "doc_id": doc_id,
            "image_path": img_path,
            "annotation_path": json_path,
            "doc_type": "ACADEMIC_ADMISSION",
            "width": width,
            "height": height,
            "pii_items": pii_items,
            "non_pii_items": non_pii_items,
            "total_pii": len(pii_items),
            "total_non_pii": len(non_pii_items)
        }
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(record, f, indent=2)

        return record

    def _apply_realistic_perturbations(self, img: Image.Image) -> Image.Image:
        """Adds slight Gaussian noise and light blur to simulate real scanner/camera capture."""
        arr = np.array(img, dtype=np.float32)
        # Add subtle Gaussian noise
        noise = np.random.normal(0, 3.5, arr.shape)
        arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
        perturbed_img = Image.fromarray(arr)
        # Light unsharp/box blur simulation occasionally
        if random.random() < 0.3:
            perturbed_img = perturbed_img.filter(ImageFilter.GaussianBlur(radius=0.4))
        return perturbed_img
