# SafeShare: AI-Driven Image Privacy Risk, Protection, Verification, and Exposure Management
## Master Product Requirements Document (PRD)

**Project:** SafeShare  
**Institution:** BMS Institute of Technology and Management  
**Department:** Artificial Intelligence and Machine Learning  
**Academic Year:** 2026–27  
**Project Category:** Research, Application Project  
**Guide:** Prof. Pramila S  
**Team:** Chethan L, Vinay Kumar G, Nitin Gopal Kalal, Pavan Suresh Sonnad

---

## 0. Purpose of This PRD

This document is the **single source of truth for the SafeShare product**. It defines the product idea, scope, complete workflow, AI/ML responsibilities, backend behavior, security requirements, exposure-discovery logic, evidence generation, final outputs, evaluation plan, and recommended implementation stack.

The frontend visual design is intentionally **not locked** to this document. The UI can be redesigned later using a separate `design.md` file without changing the product requirements or backend/AI behavior defined here.

---

# 1. Product Definition

## 1.1 Product Name

**SafeShare**

## 1.2 Working Product Title

**SafeShare: An AI-Driven Image Privacy Risk, Protection, Verification, and Exposure Management System**

## 1.3 One-Line Product Definition

> SafeShare analyzes an image for privacy-sensitive information, explains the associated risk, obtains user consent, protects selected content, repeatedly tests the protected image for residual leakage, checks supported public sources for prior exposure, verifies possible matches with evidence, and generates both a protected image and a Digital Footprint & Privacy Report PDF.

## 1.4 Core Product Idea

SafeShare is **one unified privacy lifecycle**, not two separate projects.

```text
Analyze → Assess → Consent → Protect → Attack → Verify → Discover → Evidence → Remediate → Report
```

The system answers five core questions:

1. **What sensitive information is present?**
2. **How risky is the exposure?**
3. **How can the user protect it?**
4. **Did the protection actually prevent recovery of the information?**
5. **Has the image already appeared in supported public sources, and what evidence can be shown to the user?**

---

# 2. Source Basis and Scope Boundary

## 2.1 Capabilities already established in the submitted synopsis

The submitted SafeShare synopsis establishes the following foundation:

- Computer Vision and OCR for image analysis.
- Detection of identification documents such as Aadhaar cards, passports, and driver licenses.
- Detection of contact information such as phone numbers and email addresses.
- Detection of location information such as addresses and landmarks.
- Detection of financial information such as credit-card and bank details.
- Detection of vehicle details such as registration numbers.
- Detection of digital identifiers such as QR codes and barcodes.
- Visual display of detected sensitive regions.
- Explicit user consent before applying protection.
- Blur, pixelation, masking, and related anonymization mechanisms.
- Protected-image generation while preserving remaining visual usability.

## 2.2 New extensions introduced by this PRD

The following are **proposed enhancements** to the original synopsis and must be treated as new implementation scope:

- Context-aware privacy-risk scoring.
- Adaptive protection recommendations.
- Privacy attack simulation and re-analysis loop.
- Public exposure discovery using supported public/searchable sources.
- Image fingerprinting and visual similarity matching.
- OCR/content similarity matching.
- Match-confidence classification.
- Source URL extraction.
- Evidence capture and evidence-integrity hashing.
- User-reviewed takedown/removal assistance.
- Exposure status tracking.
- Final Digital Footprint & Privacy Report PDF.

The system must not claim that it searches the entire internet, guarantees discovery of every copy, or guarantees deletion of content from a third-party service.

---

# 3. Problem Statement

People frequently share photographs on social media, messaging platforms, and online services without realizing that images may contain sensitive or critical information such as phone numbers, email addresses, residential addresses, vehicle registration numbers, identification documents, passwords, QR codes, financial information, and other Personally Identifiable Information (PII).

Manual image inspection is time-consuming and sensitive information may be missed. A privacy system therefore needs to automatically analyze an uploaded image, identify potentially sensitive information, warn the user, obtain explicit consent, and protect selected regions before sharing.

SafeShare extends this same problem into **exposure management**: if the image has already appeared publicly, the user should be able to discover supported public occurrences, inspect the source URL, review evidence for the match, and receive assistance preparing a removal request.

---

# 4. Product Vision

SafeShare should behave as an **AI privacy assistant for the full image lifecycle**.

### Before sharing

> “What am I exposing?”

### During protection

> “What should be protected and how strongly?”

### After protection

> “Is the information actually hidden?”

### After possible prior exposure

> “Where has this image appeared, and what evidence supports that finding?”

### At the end

> “Give me the protected image and a complete privacy report.”

---

# 5. Product Goals

## 5.1 Primary Goals

1. Detect multiple categories of sensitive image content.
2. Combine visual and textual signals for privacy analysis.
3. Estimate privacy risk using category, confidence, and context.
4. Provide clear, explainable alerts to the user.
5. Require explicit user consent before protection is applied.
6. Allow selective or full protection.
7. Apply category-appropriate anonymization.
8. Test the protected image against defensive privacy-attack transformations.
9. Re-run detection after each protection attempt.
10. Automatically strengthen protection when residual sensitive information remains detectable.
11. Mark the image **Privacy Verified** only when the configured verification criteria pass.
12. Search supported, public, permitted sources for potential prior image exposure.
13. Verify candidate matches using multiple independent signals.
14. Show the user the source page URL for supported matches.
15. Produce evidence describing why a source was flagged.
16. Assist the user in preparing, reviewing, and tracking removal requests.
17. Generate a protected image and a Digital Footprint & Privacy Report PDF at the end of the workflow.

## 5.2 Secondary Goals

- Preserve non-sensitive image content.
- Minimize unnecessary masking.
- Keep all decisions user-controlled.
- Provide measurable AI and privacy-performance metrics.
- Keep the implementation modular enough to replace models later.

---

# 6. Non-Goals and Safety Boundaries

SafeShare will **not**:

- bypass authentication, private accounts, access controls, CAPTCHAs, or paywalls;
- perform covert surveillance or profiling of arbitrary people;
- claim that a public match is legally proven solely from an ML score;
- automatically submit deletion requests without user review/authorization;
- guarantee deletion from a third-party website;
- promise complete internet coverage;
- claim that a hash or similarity score alone establishes ownership or authorship;
- retain unnecessary sensitive images beyond the configured retention policy.

Public-exposure discovery must use **lawful, permitted, publicly accessible or officially supported sources/APIs**.

---

# 7. Target Users

## 7.1 Primary User

A person who wants to share an image safely and wants to understand whether the image contains privacy-sensitive information.

## 7.2 Secondary User

A person who suspects that one of their images or associated information has already been publicly exposed and wants to locate, document, and respond to the exposure.

---

# 8. High-Level System Architecture

```text
┌───────────────────────────────────────────────────────────────────┐
│                           SAFE SHARE                              │
├───────────────────────────────────────────────────────────────────┤
│ Frontend: React + Vite + TypeScript + Tailwind CSS               │
└──────────────────────────────┬────────────────────────────────────┘
                               │ HTTPS / JSON / multipart
                               ▼
┌───────────────────────────────────────────────────────────────────┐
│ Backend: Python + FastAPI + Uvicorn + Pydantic + SQLAlchemy     │
├───────────────────────────────────────────────────────────────────┤
│ Authentication │ Workflow │ Orchestration │ Storage │ Reporting  │
└───────────────┬─────────────────────┬─────────────────────────────┘
                │                     │
                ▼                     ▼
┌───────────────────────────┐   ┌─────────────────────────────────┐
│ AI / COMPUTER VISION      │   │ PRIVACY / PROTECTION ENGINE    │
├───────────────────────────┤   ├─────────────────────────────────┤
│ OpenCV                    │   │ Pillow                         │
│ YOLOv8                    │   │ Blur / Pixelate / Mask / Crop │
│ PaddleOCR                 │   │ Privacy Attack Simulator      │
│ pyzbar                    │   │ Re-analysis Loop              │
│ Hugging Face / VLM        │   │ Verification                  │
└──────────────┬────────────┘   └──────────────┬──────────────────┘
               │                               │
               └──────────────┬────────────────┘
                              ▼
                   ┌─────────────────────────┐
                   │ EXPOSURE DISCOVERY      │
                   ├─────────────────────────┤
                   │ Search API adapters     │
                   │ ImageHash               │
                   │ FAISS                   │
                   │ OCR similarity          │
                   │ Source verification     │
                   └────────────┬────────────┘
                                ▼
                   ┌─────────────────────────┐
                   │ EVIDENCE + REPORT       │
                   ├─────────────────────────┤
                   │ Screenshots             │
                   │ Source URLs             │
                   │ Match metrics            │
                   │ Evidence hash           │
                   │ ReportLab + Jinja2      │
                   └────────────┬────────────┘
                                ▼
                 Protected Image + PDF Report
```

---

# 9. Complete User Workflow

## 9.1 Step 1 — Image Input

Supported entry modes:

- Upload image.
- Camera capture/live preview as an optional mode.
- Common formats such as JPEG and PNG.

The system records basic file properties and creates an internal scan identifier.

## 9.2 Step 2 — Preprocessing

Tasks:

- format normalization;
- resolution handling;
- image-quality check;
- orientation correction;
- color-space normalization;
- optional resizing for AI inference;
- safe temporary storage.

The original user image should remain unchanged and be retained only as long as permitted by the retention policy.

## 9.3 Step 3 — Multi-Modal AI Analysis

Run multiple analysis paths in parallel or staged fashion:

```text
Image
 ├── YOLOv8 → visual objects/regions
 ├── PaddleOCR → text + text boxes
 ├── pyzbar → QR/barcode data
 ├── OpenCV → image properties/features
 └── VLM → context reasoning (optional/advanced)
```

## 9.4 Step 4 — Privacy Entity Classification

Convert raw detections into semantic privacy entities such as:

- identity document;
- personal name;
- phone number;
- email address;
- address/location clue;
- vehicle registration number;
- financial data;
- QR/barcode;
- face;
- username/social identifier;
- URL or digital identifier;
- other project-supported sensitive patterns.

## 9.5 Step 5 — Privacy Risk Assessment

Each finding receives:

- category;
- location/region;
- confidence;
- severity/risk level;
- explanation;
- recommended protection.

Recommended conceptual risk levels:

```text
LOW
MEDIUM
HIGH
CRITICAL
```

The score must be treated as a project-defined **risk estimate**, not as a universal legal or security rating.

## 9.6 Step 6 — Explainable User Review

The user should see:

- what was detected;
- where it was detected;
- confidence;
- privacy category;
- why it was flagged;
- recommended action.

## 9.7 Step 7 — Explicit Consent

The user must choose one of:

- **Share Original**
- **Protect Selected Regions**
- **Protect All Detected Regions**
- **Review/Edit Before Protection**

No protection action should happen without a clear user decision, except where the user explicitly enables an automatic-protection preference.

## 9.8 Step 8 — Adaptive Anonymization

Protection options:

- Gaussian blur;
- pixelation;
- opaque mask;
- region replacement/fill where appropriate;
- crop/reframe;
- category-specific protection.

Recommended protection can depend on risk:

```text
Face           → Blur
Phone          → Pixelation / Mask
ID number      → Strong mask
QR code        → Full mask
Sensitive doc  → Region mask / crop
```

## 9.9 Step 9 — Privacy Attack Simulation

This is a defensive validation step performed against the user's own protected image.

Possible transformations include:

- upscaling;
- sharpening;
- contrast enhancement;
- resizing;
- mild compression simulation;
- crop variants;
- other controlled transformations relevant to the selected privacy category.

Each transformed image is re-evaluated using the same or complementary detectors.

## 9.10 Step 10 — Re-analysis Loop

```text
Protected Image v1
       ↓
Attack / Transformation Set
       ↓
OCR + CV Re-analysis
       ↓
Residual sensitive content?
   ┌───────────────┐
   │ YES           │ NO
   ▼               ▼
Strengthen       PASS
Protection          │
   │                ▼
   └──────↺   PRIVACY VERIFIED
```

The loop ends when:

- no configured sensitive content remains detectable;
- the configured maximum number of iterations is reached; or
- the system cannot improve the result, in which case it reports **Verification Incomplete** rather than falsely declaring safety.

## 9.11 Step 11 — Public Exposure Discovery

The system optionally uses supported public/searchable sources to look for possible occurrences of the image.

Search evidence may include:

- image perceptual hashes;
- image embeddings;
- OCR text fingerprints;
- visual features;
- source metadata when publicly available.

The discovery layer should use provider adapters so search providers can be added/replaced without changing the rest of SafeShare.

## 9.12 Step 12 — Match Verification

Each candidate result receives evidence from multiple signals, such as:

```text
Perceptual image similarity
Visual embedding similarity
OCR/text similarity
Sensitive-region similarity
Source-page evidence
```

The system classifies candidates as:

- **High-confidence match**
- **Probable match**
- **Possible match**

The exact thresholds must be calibrated on a validation dataset.

## 9.13 Step 13 — Source URL and Evidence

For a candidate source, display:

- source website/domain;
- source page URL;
- direct image URL when publicly available;
- match confidence;
- match evidence;
- detection timestamp.

Evidence may include:

- source-page screenshot;
- original/matched image comparison;
- similarity values;
- OCR overlap;
- detected-region comparison;
- source URL;
- evidence package identifier;
- SHA-256 hash of the generated evidence package.

The report must describe this as **technical evidence supporting a match**, not an automatic legal determination.

## 9.14 Step 14 — Takedown/Remediation Assistance

For each confirmed/high-confidence exposure, the user may choose:

- open source;
- generate removal request;
- review request;
- mark as submitted;
- track status;
- re-scan later.

Possible statuses:

```text
Not Submitted
Drafted
Submitted by User
Pending
Removed
Unable to Verify
```

SafeShare should never claim that a third-party removal has occurred unless the user/system can verify the public source has changed.

## 9.15 Step 15 — Final Outputs

At the end of the workflow, SafeShare must provide:

### Output A — Protected Image

```text
Protected_Image_<scan-id>.png
```

or JPEG where appropriate.

### Output B — PDF Report

```text
SafeShare_Digital_Footprint_Report_<scan-id>.pdf
```

The PDF is the consolidated record of analysis, protection, verification, public exposure findings, evidence, and remediation status.

---

# 10. AI / ML Technical Requirements

## 10.1 YOLOv8 / Object Detection

Use for visually identifiable sensitive objects or regions.

Potential classes:

- ID document;
- passport;
- driving license;
- credit/financial card;
- QR code region;
- barcode region;
- face;
- vehicle plate;
- screen/document region where supported.

Model training/fine-tuning requirements:

- custom dataset or permitted dataset;
- annotated bounding boxes;
- train/validation/test split;
- class balance analysis;
- evaluation using precision, recall and mAP as appropriate.

## 10.2 PaddleOCR

Use for:

- text detection;
- text recognition;
- text-region extraction;
- post-protection re-analysis.

Sensitive pattern detection should be implemented after OCR using deterministic patterns and/or learned text classification.

## 10.3 pyzbar / QR and Barcode Handling

Use for:

- barcode detection;
- QR decoding where readable;
- extracting QR payload when supported.

The QR payload should be classified as potentially sensitive rather than automatically treating every QR code as harmful.

## 10.4 OpenCV

Use for:

- preprocessing;
- region extraction;
- masking;
- blur;
- pixelation;
- crop operations;
- attack transformations;
- image comparison utilities;
- verification pipeline.

## 10.5 Vision-Language Model

Use as an advanced contextual reasoning component, not as the only detector.

Purpose:

- interpret the relationship between objects and OCR text;
- distinguish context where useful;
- explain why a combination of clues may create higher privacy risk;
- assist with ambiguous or context-dependent findings.

The VLM should not be trusted as the sole source of truth for deterministic PII extraction.

---

# 11. Privacy Risk Engine

## 11.1 Inputs

- detected entity type;
- model confidence;
- OCR confidence;
- object class;
- visual context;
- co-occurring entities;
- user privacy profile if enabled.

## 11.2 Outputs

```json
{
  "category": "identity_document",
  "confidence": 0.96,
  "risk": "HIGH",
  "region": [120, 220, 540, 820],
  "reason": "Identity-document layout and sensitive identity fields detected",
  "recommended_action": "STRONG_MASK"
}
```

## 11.3 Risk Reasoning

The system may conceptually combine:

```text
Sensitivity
× Confidence
× Context
× Linkability / Exposure
```

The exact mathematical formulation is an implementation decision and must be validated experimentally. The UI must present the result as a **privacy-risk estimate**, not an absolute truth.

---

# 12. Adaptive Anonymization Engine

## 12.1 Protection Objectives

The anonymizer must:

1. remove or obscure the intended sensitive information;
2. minimize unnecessary damage to surrounding image content;
3. retain sufficient visual usability;
4. produce a deterministic output for evaluation;
5. integrate with the verification loop.

## 12.2 Protection Methods

### Blur

Suitable for:
- faces;
- non-text sensitive regions;
- visual identity protection.

### Pixelation

Suitable for:
- phone numbers;
- short text regions;
- plate-like text.

### Opaque Mask

Suitable for:
- identity/document numbers;
- QR payload regions;
- financial identifiers.

### Crop / Reframe

Optional where removing the sensitive region preserves the purpose of the image.

## 12.3 Protection Strength

Minimum levels:

```text
LOW
MEDIUM
HIGH
MAXIMUM
```

The privacy attack loop can automatically escalate strength when residual information remains detectable.

---

# 13. Privacy Attack Simulator

## 13.1 Purpose

To test whether sensitive information that was intended to be hidden can still be detected from the protected image.

## 13.2 Defensive Transformations

Implement a configurable set such as:

- resize/upscale;
- sharpen;
- contrast enhancement;
- brightness adjustments;
- recompression simulation;
- controlled crop variants.

## 13.3 Verification Rule

The protected image passes only when all required configured detectors fail to recover the protected sensitive content within the project-defined tolerance.

## 13.4 Outputs

```json
{
  "iterations": 2,
  "initial_sensitive_regions": 4,
  "residual_sensitive_regions": 0,
  "status": "PRIVACY_VERIFIED"
}
```

---

# 14. Digital Exposure Discovery Engine

## 14.1 Purpose

Determine whether a user's image or a visually/content-related copy appears in **supported public and searchable sources**.

## 14.2 Search Provider Architecture

Use a provider-adapter pattern:

```text
Exposure Discovery API
        │
        ├── Google provider adapter (if permitted/available)
        ├── Bing provider adapter (if permitted/available)
        ├── Other authorized provider adapters
        └── Controlled test-source adapter for development
```

Provider availability, pricing, quotas, authentication, and usage terms must be checked during implementation.

## 14.3 Search Signals

### Perceptual Hash

Use `ImageHash`-style perceptual hashing for near-duplicate images.

### Visual Embeddings

Use an embedding model to compare visually similar images that are not hash-identical.

### FAISS

Use FAISS when a local indexed similarity search is needed for candidate images/embeddings.

### OCR Fingerprint

Extract stable textual features and compare them with candidate results.

## 14.4 Match Decision

A candidate result should ideally be supported by multiple signals.

Example:

```text
Image similarity:       97.4%
OCR similarity:         94.1%
Sensitive region match: YES
Source-page evidence:   YES

Classification: HIGH-CONFIDENCE MATCH
```

---

# 15. Evidence Engine

## 15.1 Evidence Package Contents

For each high-confidence/probable match, store:

- source URL;
- source domain;
- optional direct-image URL;
- retrieved/captured timestamp;
- screenshot of source page where permitted;
- original image reference;
- matched image reference;
- image similarity score;
- OCR similarity score;
- detected sensitive regions;
- match classification;
- evidence ID;
- SHA-256 integrity hash of the evidence package.

## 15.2 Evidence UI

The user should be able to view:

```text
Original Image  ↔  Found Online

Similarity: 97.4%
OCR overlap: 94.1%
Source: example.com
URL: https://example.com/post/123
Status: High-confidence match
```

## 15.3 Evidence Integrity

The evidence package may be hashed with SHA-256. The hash verifies integrity of the stored package after generation; it does not by itself establish legal admissibility.

---

# 16. Digital Footprint Report PDF

## 16.1 Required Sections

### Cover / Summary
- SafeShare name/logo;
- scan identifier;
- scan date/time;
- final privacy status.

### Image Summary
- filename;
- format;
- dimensions;
- file size;
- optional metadata findings.

### Sensitive Information Findings
For each finding:
- category;
- confidence;
- location;
- risk;
- explanation;
- recommended action.

### Protection Summary
- user consent decision;
- protected regions;
- protection method;
- iteration count.

### Privacy Verification
- attacks/transforms executed;
- detector re-analysis results;
- residual sensitive content;
- final verification status.

### Public Exposure Results
For each candidate:
- domain;
- source URL;
- match confidence;
- evidence summary;
- timestamp.

### Evidence
- source-page screenshots where permitted;
- original/matched comparison;
- similarity metrics;
- evidence ID;
- evidence integrity hash.

### Remediation
- request draft status;
- user-submitted status if manually recorded;
- current verification status.

### Final Status
Examples:

```text
PRIVACY VERIFIED — No residual sensitive content detected.

PUBLIC EXPOSURE FOUND — 2 supported public matches identified.
```

---

# 17. Exact Technology Stack

The implementation stack should default to the following technologies.

## 17.1 Frontend

- **React**
- **Vite**
- **TypeScript**
- **Tailwind CSS**
- **Lucide Icons** or similarly lightweight icon set

Purpose:
- responsive web application;
- image upload/camera interface;
- visual region review;
- consent UI;
- protection controls;
- exposure-results UI;
- PDF/image download.

The visual language can be revised later without changing product behavior.

## 17.2 Backend

- **Python**
- **FastAPI**
- **Uvicorn**
- **Pydantic**
- **SQLAlchemy**

Purpose:
- REST APIs;
- workflow orchestration;
- request validation;
- model invocation;
- scan lifecycle;
- database access;
- report generation orchestration.

## 17.3 AI / Computer Vision

- **OpenCV**
- **YOLOv8**
- **PaddleOCR**
- **pyzbar**
- **Hugging Face ecosystem / suitable Vision-Language Model**

## 17.4 Privacy Processing

- **Pillow**
- custom anonymization engine using Pillow/OpenCV
- privacy-attack simulator
- OCR/CV re-analysis loop

## 17.5 Digital Exposure Discovery

- authorized **Google/Bing/other public-search provider adapters** where available and permitted;
- **ImageHash** for perceptual image similarity;
- **FAISS** for local embedding/vector similarity search;
- OCR/text similarity logic.

## 17.6 Data and Storage

- **PostgreSQL** for application data;
- **AWS S3 or local object storage** for images/evidence depending on deployment;
- encrypted storage policies.

## 17.7 Security

- **HTTPS/TLS** for transport;
- **AES-256** or approved modern encryption at rest where required;
- **JWT** for authentication if accounts are enabled;
- secure secret management;
- controlled file retention and deletion.

## 17.8 Report Generation

- **ReportLab** for PDF generation;
- **Jinja2** for report templates or HTML-like template rendering where useful.

## 17.9 Development / Deployment

- **Git + GitHub**
- **Docker**
- environment-specific configuration files;
- optional GPU deployment for AI inference.

---

# 18. Backend API Requirements

Illustrative API surface:

```text
POST   /api/scans
GET    /api/scans/{scan_id}
POST   /api/scans/{scan_id}/analyze
GET    /api/scans/{scan_id}/findings
POST   /api/scans/{scan_id}/consent
POST   /api/scans/{scan_id}/protect
POST   /api/scans/{scan_id}/verify
POST   /api/scans/{scan_id}/exposure-search
GET    /api/scans/{scan_id}/exposures
POST   /api/exposures/{exposure_id}/verify
POST   /api/exposures/{exposure_id}/removal-request
GET    /api/scans/{scan_id}/report
GET    /api/scans/{scan_id}/protected-image
```

The exact route names may be adjusted during implementation, but functional responsibilities must remain.

---

# 19. Data Model

## Scan

```text
scan_id
user_id (optional)
original_filename
mime_type
width
height
created_at
status
final_status
```

## Finding

```text
finding_id
scan_id
category
confidence
risk_level
bbox_or_region
ocr_text_reference
explanation
recommended_action
```

Sensitive raw text should not be stored unnecessarily in logs.

## ProtectionAttempt

```text
attempt_id
scan_id
method
strength
iteration
residual_count
status
created_at
```

## Exposure

```text
exposure_id
scan_id
source_url
domain
direct_image_url
similarity_score
ocr_similarity
match_classification
first_detected_at
last_checked_at
status
```

## Evidence

```text
evidence_id
exposure_id
screenshot_path
comparison_path
metrics_json
evidence_hash
created_at
```

## RemovalRequest

```text
request_id
exposure_id
template_type
status
submitted_at
last_checked_at
notes
```

---

# 20. Frontend Functional Screens

The exact visual styling is **not fixed here** and can be changed later.

Required product states/screens:

1. Landing / Dashboard.
2. Upload or Camera Input.
3. AI Scan Progress.
4. Privacy Findings.
5. Risk Explanation.
6. Consent / Protection Decision.
7. Protection Editor.
8. Privacy Verification / Attack Results.
9. Public Exposure Results.
10. Source Evidence View.
11. Takedown / Remediation View.
12. Final Results.
13. Protected Image Preview/Download.
14. PDF Report Preview/Download.
15. Error / Empty / Processing states.

The separate `SafeShare_Frontend_Design.md` document may redefine layout, colors, typography, animations, spacing, and component styling without changing the PRD's functional requirements.

---

# 21. Final Results Screen

The final user-facing result must prioritize the two requested outputs.

```text
SAFE SHARE COMPLETE

┌───────────────────────────┐
│ Protected Image           │
│                           │
│ [Preview]                 │
│ [Download Image]          │
└───────────────────────────┘

┌───────────────────────────┐
│ Digital Footprint Report  │
│                           │
│ [Preview PDF]             │
│ [Download PDF]            │
└───────────────────────────┘
```

The screen should also show a concise status such as:

```text
Privacy Verification: PASSED
Public Exposure: 2 matches found
Report: Generated
```

---

# 22. Security and Privacy Requirements

## 22.1 Data Minimization

- Do not store raw sensitive OCR text unless required.
- Store derived labels and references where possible.
- Delete temporary images after processing according to configured retention.

## 22.2 Transport Security

All production API communication must use HTTPS/TLS.

## 22.3 Storage Security

Sensitive image/evidence objects should use encrypted storage where available.

## 22.4 Authentication

JWT-based authentication may be enabled for multi-user deployment.

## 22.5 Authorization

Users must only access their own scans, images, reports, and exposure records.

## 22.6 Logging

Logs must avoid sensitive raw image content and raw PII whenever possible.

## 22.7 Temporary Files

Temporary model-processing files must be securely deleted after processing or retained only when needed for the report/evidence workflow.

---

# 23. Performance Requirements

The original synopsis proposes real-time-oriented goals including processing standard-resolution images within approximately 5 seconds and a minimum detection accuracy target of 90% with a false-positive target below 5%. These remain **project targets**, not guaranteed results.

Recommended implementation metrics:

- image preprocessing time;
- detection time;
- OCR time;
- anonymization time;
- verification-loop time;
- exposure-discovery time;
- PDF-generation time;
- end-to-end latency.

If public exposure discovery is slow because of external search providers, it should run asynchronously with visible progress.

---

# 24. Evaluation Plan

## 24.1 Detection Evaluation

Measure:

- Precision
- Recall
- F1-score
- mAP where appropriate
- False-positive rate

## 24.2 OCR Evaluation

Measure:

- character recognition quality;
- entity extraction precision/recall;
- false sensitive-pattern detections.

## 24.3 Anonymization Evaluation

Measure:

- sensitive-region protection success;
- residual leakage;
- image-quality degradation;
- useful-content retention.

## 24.4 Privacy Attack Evaluation

Measure:

- sensitive recovery rate before protection;
- residual recovery after each iteration;
- number of iterations required;
- final pass rate.

## 24.5 Exposure Discovery Evaluation

On a controlled test set:

- true-match rate;
- false-match rate;
- precision of high-confidence classification;
- OCR similarity reliability;
- visual similarity reliability;
- source retrieval success.

## 24.6 Report Evaluation

Check that every report contains:

- scan identifier;
- findings;
- protection status;
- verification status;
- exposure results;
- URLs;
- evidence references;
- timestamps;
- final protected-image reference.

---

# 25. Acceptance Criteria

The MVP/full prototype is acceptable when all of the following are true:

1. A user can upload an image.
2. The system runs the configured AI/CV/OCR pipeline.
3. Sensitive regions are displayed with categories and confidence.
4. A privacy-risk estimate is displayed.
5. The system asks for explicit consent before protection.
6. The user can choose selective or full protection.
7. The system produces a protected image.
8. The protected image is tested through the privacy-attack/re-analysis loop.
9. The system does not mark the image verified when configured sensitive content is still detectable.
10. The system can search configured public/searchable sources for exposure where provider access is available.
11. A candidate match includes a source URL.
12. Match evidence is available for high-confidence/probable results.
13. A removal-request draft can be generated for a user-reviewed source.
14. A Digital Footprint & Privacy Report PDF is generated.
15. The user can download both the protected image and the PDF report.
16. Sensitive user data is handled according to the configured security/retention rules.

---

# 26. Suggested Project Structure

```text
safeshare/
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── hooks/
│   └── types/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── ai/
│   │   ├── privacy/
│   │   ├── exposure/
│   │   ├── evidence/
│   │   ├── reports/
│   │   ├── storage/
│   │   └── security/
│   └── tests/
│
├── models/
│   ├── yolo/
│   └── vlm/
│
├── datasets/
├── reports/
├── evidence/
├── storage/
├── scripts/
├── docker/
│
├── PRD.md
└── design.md
```

---

# 27. Suggested Development Phases

## Phase 1 — Foundation

- React/Vite frontend;
- FastAPI backend;
- image upload;
- basic storage;
- database setup.

## Phase 2 — AI Detection

- OpenCV preprocessing;
- YOLOv8 integration;
- PaddleOCR integration;
- QR/barcode detection;
- sensitive pattern classification.

## Phase 3 — Privacy Protection

- finding visualization;
- consent workflow;
- blur/pixelation/masking;
- protected-image generation.

## Phase 4 — Privacy Verification

- attack simulator;
- re-analysis;
- adaptive protection loop;
- privacy-verification status.

## Phase 5 — Exposure Discovery

- ImageHash;
- embedding generation;
- FAISS index/search where applicable;
- supported search-provider adapters;
- candidate source URLs.

## Phase 6 — Evidence and Remediation

- source-page evidence capture where permitted;
- similarity reports;
- evidence package hashing;
- removal-request generator;
- exposure status tracking.

## Phase 7 — Final Reports

- ReportLab/Jinja2 PDF generation;
- protected-image download;
- final report screen;
- evaluation metrics.

## Phase 8 — Hardening

- security review;
- error handling;
- performance optimization;
- testing;
- Dockerization;
- demonstration scenario.

---

# 28. Demo Scenario for Viva / Evaluation

Use one carefully prepared image containing several privacy elements.

### Step 1
Upload the image.

### Step 2
SafeShare highlights:

```text
Identity document — HIGH
Phone number — MEDIUM
QR code — HIGH
Face — HIGH
```

### Step 3
User selects **Protect Selected Regions**.

### Step 4
SafeShare masks the selected regions.

### Step 5
Privacy Attack Simulator attempts controlled recovery.

First attempt:

```text
Phone number still partially detected.
```

### Step 6
System strengthens protection.

Second attempt:

```text
No sensitive content recovered.
```

Status:

**PRIVACY VERIFIED ✅**

### Step 7
Exposure discovery checks configured public sources.

Example result:

```text
Potential public match found.
Similarity: 96.8%
Source: https://example.com/post/123
```

### Step 8
User opens evidence.

SafeShare shows:

- source URL;
- source-page evidence;
- side-by-side comparison;
- similarity values;
- timestamp.

### Step 9
User generates a removal request draft.

### Step 10
SafeShare generates:

```text
Protected_Image.png
+
SafeShare_Digital_Footprint_Report.pdf
```

This is the final demo endpoint.

---

# 29. Core Novelty Statement

SafeShare should be presented as more than an anonymization utility.

### Core contribution

> **A closed-loop, user-consented image privacy pipeline that combines multi-modal AI detection, context-aware privacy-risk analysis, adaptive anonymization, defensive privacy-attack verification, and public-exposure evidence generation in one workflow.**

### Main technical distinction

A conventional masking tool stops at:

```text
Detect → Blur
```

SafeShare continues:

```text
Detect
→ Assess
→ Ask
→ Protect
→ Attack
→ Re-check
→ Verify
→ Discover exposure
→ Verify match
→ Collect evidence
→ Assist remediation
→ Report
```

---

# 30. UI Flexibility Rule

The PRD does **not** freeze the visual interface.

The frontend team may later change:

- colors;
- typography;
- layout;
- card composition;
- navigation;
- animations;
- chart styles;
- responsive layouts;
- wording;
- visual density.

The following must remain stable unless the product requirements themselves are intentionally changed:

- user consent;
- AI/privacy analysis;
- protection pipeline;
- attack/re-analysis loop;
- exposure discovery behavior;
- evidence requirements;
- final protected-image output;
- final PDF-report output;
- security boundaries.

The separate frontend `design.md` is therefore a **replaceable presentation specification**, while this PRD remains the master product/technical specification.

---

# 31. Final Product Definition

SafeShare is a unified AI-driven privacy system with the following final behavior:

```text
1. Accept image
2. Understand image using AI/CV/OCR
3. Detect sensitive information
4. Estimate privacy risk
5. Explain findings
6. Obtain user consent
7. Protect selected/all sensitive regions
8. Attack-test the protected image defensively
9. Re-run detection
10. Strengthen protection if necessary
11. Mark the image Privacy Verified when the configured checks pass
12. Search supported public sources for possible prior exposure
13. Verify candidate matches
14. Show the specific source URL
15. Generate evidence
16. Assist the user with a removal/takedown request
17. Track exposure/remediation status
18. Generate the final protected image
19. Generate the Digital Footprint & Privacy Report PDF
```

## Final deliverables

**Protected Image**  
The privacy-protected version intended for sharing.

**Digital Footprint & Privacy Report PDF**  
A consolidated record of detected privacy risks, consent decision, protection actions, privacy-verification results, public-exposure findings, source URLs, supporting evidence, and remediation status.

---

# 32. Implementation Principle

Build the project so every major AI/privacy component is replaceable behind a service interface.

For example:

```text
ObjectDetector
OCRService
PrivacyRiskEngine
AnonymizationEngine
PrivacyAttackEngine
ExposureSearchProvider
MatchVerifier
EvidenceService
ReportService
```

This allows the team to improve one model or provider later without rewriting the whole application.

**End of PRD.**
