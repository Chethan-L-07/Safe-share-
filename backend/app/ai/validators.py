import re
from typing import Dict, Any, List, Tuple

# Fixed allowed document types & field categories
DOCUMENT_TYPES = [
    "PAN Card",
    "Aadhaar Card",
    "Driving Licence",
    "Voter ID",
    "Passport",
    "GST Certificate",
    "E-Way Bill",
    "Bank Document",
    "Other Document",
]

FIELD_CATEGORIES = [
    "PAN Number",
    "Aadhaar Number",
    "GSTIN",
    "Passport Number",
    "Driving Licence Number",
    "Voter ID Number",
    "Vehicle Number",
    "Bank Account",
    "IFSC Code",
    "Full Name",
    "Father Name",
    "Date of Birth",
    "Phone Number",
    "Email Address",
    "Address",
    "Photo",
    "Signature",
    "QR Code",
    "Barcode",
    "Document Number",
]

# Verhoeff Checksum Tables for 12-digit Indian Aadhaar Validation
_VERHOEFF_D = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]

_VERHOEFF_P = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]

_PAN_RE = re.compile(r"^[A-Z]{5}[0-9]{4}[A-Z]$")
_GSTIN_RE = re.compile(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$")
_VEHICLE_RE = re.compile(r"^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$")
_IFSC_RE = re.compile(r"^[A-Z]{4}0[A-Z0-9]{6}$")
_PASSPORT_RE = re.compile(r"^[A-Z][0-9]{7}$")
_VOTER_RE = re.compile(r"^[A-Z]{3}[0-9]{7}$")
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_RE = re.compile(r"^(?:\+?91)?[6-9][0-9]{9}$")

_GSTIN_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def verify_verhoeff(num_str: str) -> bool:
    """Validate a 12-digit string using the Verhoeff checksum algorithm."""
    if not num_str.isdigit() or len(num_str) != 12 or num_str[0] in ("0", "1"):
        return False
    c = 0
    for i, item in enumerate(reversed(num_str)):
        c = _VERHOEFF_D[c][_VERHOEFF_P[i % 8][int(item)]]
    return c == 0


def verify_gstin_checksum(gstin: str) -> bool:
    """Validate a 15-char Indian GSTIN including its Luhn Mod-36 check digit."""
    clean = re.sub(r"\s+", "", gstin.upper())
    if not _GSTIN_RE.match(clean):
        return False
    factor = 1
    total = 0
    cp_chars = len(_GSTIN_CHARSET)
    for char in clean[:-1]:
        code_point = _GSTIN_CHARSET.index(char)
        digit = factor * code_point
        factor = 2 if factor == 1 else 1
        digit = (digit // cp_chars) + (digit % cp_chars)
        total += digit
    remainder = total % cp_chars
    check_code_point = (cp_chars - remainder) % cp_chars
    return _GSTIN_CHARSET[check_code_point] == clean[-1]


def verify_pan_format(pan: str) -> bool:
    clean = re.sub(r"\s+", "", pan.upper())
    return bool(_PAN_RE.match(clean))


def verify_vehicle_format(plate: str) -> bool:
    clean = re.sub(r"[\s-]+", "", plate.upper())
    return bool(_VEHICLE_RE.match(clean))


def redact_preview(value: str, category: str) -> str:
    """Return a privacy-safe masked preview; raw value is never persisted or exported."""
    if category in ("Photo", "Signature", "QR Code", "Barcode"):
        return f"[{category}]"
    clean = value.strip()
    if len(clean) <= 4:
        return "****"
    return f"{clean[:2]}{'*' * min(8, max(2, len(clean) - 4))}{clean[-2:]}"


def validate_field_format(category: str, raw_value: str, document_type: str) -> Tuple[str, str, str]:
    """
    Validate and cross-check category against Indian formats.
    Returns (corrected_category, format_status, validation_note).
    format_status is one of: 'Format verified', 'Needs review', 'Visual / Text'.
    """
    val = (raw_value or "").strip()
    alnum = re.sub(r"[\s-]+", "", val).upper()

    # Cross-type guard: never mislabel a 15-char GSTIN as PAN or Aadhaar,
    # and never mislabel a 10-char alphanumeric PAN as Aadhaar.
    if _GSTIN_RE.match(alnum):
        category = "GSTIN"
    elif _PAN_RE.match(alnum) and category in ("Aadhaar Number", "GSTIN", "Document Number"):
        category = "PAN Number"

    if category == "PAN Number":
        if verify_pan_format(alnum):
            return category, "Format verified", "Valid 10-character PAN structure (AAAAA9999A)."
        return category, "Needs review", "Does not strictly match AAAAA9999A pattern."

    if category == "Aadhaar Number":
        digits = re.sub(r"[\s-]+", "", val)
        if digits.isdigit() and len(digits) == 12:
            if verify_verhoeff(digits):
                return category, "Format verified", "Valid 12-digit Aadhaar (Verhoeff checksum passed)."
            return category, "Needs review", "12 digits found, but Verhoeff checksum failed."
        return category, "Needs review", "Masked or incomplete 12-digit Aadhaar number."

    if category == "GSTIN":
        if verify_gstin_checksum(alnum):
            return category, "Format verified", "Valid 15-character GSTIN (check digit passed)."
        if _GSTIN_RE.match(alnum):
            return category, "Needs review", "15-character GSTIN pattern matched, check digit failed."
        return category, "Needs review", "Does not match 15-character GSTIN structure."

    if category == "Vehicle Number":
        if verify_vehicle_format(alnum):
            return category, "Format verified", "Valid Indian vehicle registration pattern."
        return category, "Needs review", "Verify registration plate characters."

    if category == "IFSC Code":
        if _IFSC_RE.match(alnum):
            return category, "Format verified", "Valid 11-character IFSC code."
        return category, "Needs review", "Does not match AAAA0XXXXXX pattern."

    if category == "Passport Number":
        if _PASSPORT_RE.match(alnum):
            return category, "Format verified", "Valid Indian passport format."
        return category, "Needs review", "Check passport number characters."

    if category == "Voter ID Number":
        if _VOTER_RE.match(alnum):
            return category, "Format verified", "Valid EPIC Voter ID format."
        return category, "Needs review", "Check Voter ID characters."

    if category == "Phone Number":
        digits_only = re.sub(r"[\s().+-]+", "", val)
        if _PHONE_RE.match(digits_only):
            return category, "Format verified", "Valid 10-digit Indian mobile number."
        return category, "Needs review", "Check phone number digits."

    if category == "Email Address":
        if _EMAIL_RE.match(val):
            return category, "Format verified", "Valid email format."
        return category, "Needs review", "Check email syntax."

    return category, "Detected", f"Extracted from {document_type}."


def sanitize_detection_payload(raw_result: Dict[str, Any], img_w: int, img_h: int) -> Dict[str, Any]:
    """Normalize AI output, apply deterministic Indian format validators, and strip raw PII."""
    doc_type = raw_result.get("document_type", "Other Document")
    if doc_type not in DOCUMENT_TYPES:
        doc_type = "Other Document"

    raw_fields = raw_result.get("fields", [])
    cleaned_fields: List[Dict[str, Any]] = []

    for idx, item in enumerate(raw_fields):
        category = item.get("category", "Document Number")
        if category not in FIELD_CATEGORIES:
            category = "Document Number"

        printed_label = str(item.get("printed_label") or category).strip()[:80]
        raw_value = str(item.get("value") or "").strip()

        # Parse box_2d [ymin, xmin, ymax, xmax] scaled 0..1000
        box = item.get("box_2d") or [0, 0, 0, 0]
        if isinstance(box, list) and len(box) == 1 and isinstance(box[0], list):
            box = box[0]
        if not isinstance(box, (list, tuple)) or len(box) < 4:
            continue

        ymin, xmin, ymax, xmax = [float(v) for v in box[:4]]
        raw_x1 = int(xmin * img_w / 1000.0)
        raw_y1 = int(ymin * img_h / 1000.0)
        raw_x2 = int(xmax * img_w / 1000.0)
        raw_y2 = int(ymax * img_h / 1000.0)
        raw_w = max(1, raw_x2 - raw_x1)
        raw_h = max(1, raw_y2 - raw_y1)

        corrected_cat, format_status, validation_note = validate_field_format(
            category, raw_value, doc_type
        )

        # Err on slightly generous coverage so top/bottom/end characters are never half-visible
        if corrected_cat in ("Photo", "Signature", "QR Code", "Barcode"):
            pad_l = pad_r = max(5, int(img_w * 0.006))
            pad_t = pad_b = max(5, int(img_h * 0.006))
        else:
            pad_l = pad_r = max(8, int(max(raw_w * 0.08, img_w * 0.010)))
            pad_t = max(8, int(max(raw_h * 0.30, img_h * 0.008)))
            pad_b = max(6, int(max(raw_h * 0.22, img_h * 0.006)))

        px_x = max(0, raw_x1 - pad_l)
        px_y = max(0, raw_y1 - pad_t)
        right = min(img_w, raw_x2 + pad_r)
        bottom = min(img_h, raw_y2 + pad_b)
        px_w = max(0, right - px_x)
        px_h = max(0, bottom - px_y)
        if px_w <= 2 or px_h <= 2:
            continue

        # Normalize confidence
        try:
            conf = max(0.5, min(0.99, float(item.get("confidence", 0.92))))
        except Exception:
            conf = 0.92

        cleaned_fields.append({
            "id": f"f-{idx + 1}",
            "category": corrected_cat,
            "printed_label": printed_label,
            "format_status": format_status,
            "validation_note": validation_note,
            "redacted_preview": redact_preview(raw_value, corrected_cat),
            "confidence": round(conf, 2),
            "bbox": {
                "x": px_x,
                "y": px_y,
                "width": px_w,
                "height": px_h,
            },
        })

    return {
        "document_type": doc_type,
        "fields": cleaned_fields,
    }
