from typing import List, Dict, Any

class PrivacyRiskEngine:
    # Base Sensitivity weights (1.0 to 10.0 scale)
    BASE_SENSITIVITY = {
        "identity_document": 9.5,
        "aadhaar_number": 9.5,
        "pan_number": 9.0,
        "ssn_number": 9.8,
        "financial_data": 9.5,
        "credit_card": 9.5,
        "bank_ifsc": 8.0,
        "qr_barcode": 8.0,
        "phone_number": 7.5,
        "email_address": 7.0,
        "face": 7.5,
        "vehicle_plate": 6.5,
        "address_location": 7.0,
        "phone_screen": 6.0,
        "document_screen": 6.0,
        "ip_address": 5.0,
        "username": 4.5,
        "other": 3.0
    }

    RECOMMENDED_ACTIONS = {
        "identity_document": "STRONG_MASK",
        "aadhaar_number": "STRONG_MASK",
        "pan_number": "STRONG_MASK",
        "ssn_number": "STRONG_MASK",
        "financial_data": "STRONG_MASK",
        "credit_card": "STRONG_MASK",
        "qr_barcode": "STRONG_MASK",
        "face": "BLUR",
        "phone_number": "PIXELATE",
        "email_address": "PIXELATE",
        "vehicle_plate": "PIXELATE",
        "address_location": "PIXELATE",
        "phone_screen": "BLUR",
        "document_screen": "STRONG_MASK",
        "other": "BLUR"
    }

    EXPLANATIONS = {
        "identity_document": "Government or official identity document structure detected. High linkability and fraud vulnerability.",
        "aadhaar_number": "National unique identification number detected. Severe identity theft risk.",
        "pan_number": "Tax identification number detected. Financial account linkability risk.",
        "ssn_number": "Social security number detected. Critical identity theft exposure.",
        "credit_card": "Payment card number detected. Immediate financial loss and card fraud risk.",
        "financial_data": "Banking or financial details detected.",
        "qr_barcode": "Machine-readable barcode/QR detected which may encode personal URLs, contact cards, or payment IDs.",
        "face": "Biometric face region detected. Enables automated facial recognition and identity correlation.",
        "phone_number": "Direct personal phone number detected. Spam, phishing, and SIM swap risk.",
        "email_address": "Personal or corporate email address detected. Target for phishing and account correlation.",
        "vehicle_plate": "Vehicle registration plate detected. Exposes owner registration records and commute tracking.",
        "address_location": "Physical address or identifiable location markers detected.",
        "phone_screen": "Active device screen containing private notifications or messages.",
        "document_screen": "Digital document or spreadsheet displaying structured private data.",
        "other": "Potential privacy sensitive element detected."
    }

    def evaluate_finding(self, entity: Dict[str, Any], co_occurring_categories: List[str]) -> Dict[str, Any]:
        category = entity.get("category", "other")
        confidence = float(entity.get("confidence", 0.8))
        
        base_sens = self.BASE_SENSITIVITY.get(category, 5.0)
        
        # Context boost: if co-occurring with an ID or face or phone, increase risk score
        context_multiplier = 1.0
        if len(co_occurring_categories) > 2:
            context_multiplier += 0.15
        if ("face" in co_occurring_categories and category in ["phone_number", "email_address", "identity_document"]):
            context_multiplier += 0.2

        composite_score = (base_sens * confidence * context_multiplier)
        
        if composite_score >= 8.5:
            risk_level = "CRITICAL"
        elif composite_score >= 6.5:
            risk_level = "HIGH"
        elif composite_score >= 4.0:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        recommended_action = self.RECOMMENDED_ACTIONS.get(category, "BLUR")
        explanation = entity.get("explanation") or self.EXPLANATIONS.get(category, f"Sensitive {category.replace('_', ' ')} detected.")
        sub_cat = entity.get("sub_category") or category.replace("_", " ").title()

        return {
            "category": category,
            "sub_category": sub_cat,
            "confidence": confidence,
            "risk_level": risk_level,
            "composite_score": round(composite_score, 2),
            "bbox": entity.get("bbox"),
            "ocr_text_reference": entity.get("token_ref"),
            "explanation": explanation,
            "recommended_action": recommended_action,
            "selected_for_protection": True
        }

    def compute_overall_scan_risk(self, findings: List[Dict[str, Any]]) -> str:
        if not findings:
            return "LOW"
        risk_levels = [f["risk_level"] for f in findings]
        if "CRITICAL" in risk_levels:
            return "CRITICAL"
        elif "HIGH" in risk_levels:
            return "HIGH"
        elif "MEDIUM" in risk_levels:
            return "MEDIUM"
        return "LOW"
