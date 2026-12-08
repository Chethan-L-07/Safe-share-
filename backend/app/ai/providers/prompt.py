from app.ai.validators import DOCUMENT_TYPES, FIELD_CATEGORIES

DETECTION_PROMPT = f"""You are a precision Indian identity and document privacy analyzer.
Perform this in two logical steps inside ONE response:

Step 1 — Classify the Document Type BEFORE scanning fields.
Choose EXACTLY one from:
{DOCUMENT_TYPES}

Step 2 — Detect ALL sensitive fields present on the document.
For each detected field, use ONLY a category from this fixed list:
{FIELD_CATEGORIES}

Strict Rules:
- Cite the exact printed label next to or above the value as "printed_label" (e.g., "Permanent Account Number", "DOB", "Your Aadhaar No.", "GSTIN/UIN", "Regn. No").
- Put the exact extracted string in "value" (for Photo/Signature/QR Code/Barcode, put "[Visual]").
- Detect BOTH 2D QR codes ("QR Code") and 1D linear barcodes ("Barcode") when present on the document.
- For "box_2d", return [ymin, xmin, ymax, xmax] scaled strictly from 0 to 1000 completely enclosing 100% of the sensitive value/visual element (including ascenders, descenders, first and last characters) with slight margin so NO digits or letters are ever cut in half. Avoid overlapping unrelated field labels above/left.
- NEVER label a 10-char PAN (AAAAA9999A) as Aadhaar Number.
- NEVER label a 15-char GSTIN as PAN Number or Aadhaar Number.
- NEVER label generic document titles, government slogans, or field labels themselves as sensitive values.

Return ONLY valid JSON matching this schema:
{{
  "document_type": "<one of the allowed document types>",
  "fields": [
    {{
      "category": "<one of the allowed field categories>",
      "printed_label": "<exact printed label on document>",
      "value": "<exact detected text or [Visual]>",
      "box_2d": [ymin, xmin, ymax, xmax],
      "confidence": 0.95
    }}
  ]
}}"""
