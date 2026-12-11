# SafeShare — Privacy-Preserving Indian Document Redaction & Verification

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-101D38?style=flat-square)](https://safeshare-five.vercel.app)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript%20%2B%20Vite-233E7B?style=flat-square)](#tech-stack)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python-1E6B52?style=flat-square)](#tech-stack)

SafeShare is a privacy-first web application designed to protect Indian identity and financial documents (**Aadhaar Card, PAN Card, Driving Licence, Voter ID, Passport, GST Certificate, E-Way Bill, and Bank Documents**) before sharing them online.

It combines a **single-call multimodal Vision AI detector** with **deterministic Indian format checksum validators**, **client-side canvas masking**, an **in-browser closed-loop OCR attack verifier** (`tesseract.js`), a **non-sensitive 1-page Audit PDF**, and **reverse image leak checks** with **DPDP Act 2023 & IT Rules** takedown email drafting.

**Live Deployment:** [https://safeshare-five.vercel.app](https://safeshare-five.vercel.app)

---

## Key Features

- **Zero-Storage Privacy Architecture**
  - Original images never touch disk or persistent database storage.
  - Server-side AI detection processes uploaded bytes transiently in volatile RAM (`_EPHEMERAL_RAM_STORE`, 90-second auto-expiry).
  - Redaction, OCR attack verification, protected PNG export, and Audit PDF generation execute 100% locally in the browser.
- **Classify-First AI Detection + Indian Format Validators**
  - Swappable `VisionProviderManager` (`OpenAIVisionProvider` primary + toggleable `GeminiVisionProvider` fallback via Settings).
  - Enforces document-type classification prior to field extraction and cites printed card labels alongside fixed categories.
  - Validates Indian formats deterministically: **PAN** (`AAAAA9999A`), **Aadhaar** (12-digit Verhoeff checksum), **GSTIN** (15-character pattern + weighted check digit), **Vehicle Number**, **IFSC**, **Passport**, and **Voter ID**.
- **Interactive Client-Side Masking**
  - Masking modes: **Solid Black Box** (recommended safest), **Blur**, and **Pixelate**.
  - Interactive manual bounding-box drawing, resizing/moving, Zoom (`1x / 1.5x / 2x`), and a hover/touch inspect loupe (`2.4x`).
  - Dynamic document-specific security themes, official regulatory guidance banners, and one-tap quick mask presets.
- **Closed-Loop Browser OCR Verification (`tesseract.js`)**
  - Runs an adversarial OCR attack test directly on the masked canvas to confirm hidden numbers/QR regions cannot be recovered.
  - Automatically detects any leaked regions and reinforces masking before re-verifying until all fields pass.
- **Audit Report PDF & History**
  - Generates a 1-page Audit Report PDF (`jspdf`) logging document type, fields found, format check badges, masking methods, OCR pass/fail result, and timestamp — **without ever printing or saving sensitive values**.
  - Saves scan metadata and SHA hashes (no original images) to SQLite History.
- **Online Exposure Check & Legal Takedown Drafts**
  - Searches via **SerpApi Google Lens API** (cached in SQLite by image hash so re-opening consumes zero duplicate quota), alongside manual **Google Lens** and **TinEye** buttons.
  - Drafts a **DPDP Act 2023 & IT Rules** removal email (`Open in Gmail`) per matched result — never auto-sent.

---

## Architecture Overview

```mermaid
flowchart LR
    A["1. Upload Image\n(Browser, <=10 MB)"] --> B["2. Vision AI Router\n(FastAPI 90s RAM Only)"]
    B --> C["3. Indian Validators\n(PAN / Verhoeff / GSTIN)"]
    C --> D["4. Browser Canvas Masking\n(Black Box / Blur / Pixelate)"]
    D --> E["5. Browser OCR Attack Verify\n(tesseract.js)"]
    E -- "Leak detected -> Auto Re-Mask" --> D
    E -- "All fields verified" --> F["6. Protected PNG & Audit PDF\n+ SerpApi Check / Gmail Draft"]
```

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, `axios`, `tesseract.js`, `jspdf`, `lucide-react`, `webkul-micron`, `gsap`, `lenis`
- **Backend:** FastAPI, Uvicorn, Pydantic v2, SQLAlchemy, SQLite, Pillow, `httpx`, `google-genai`
- **External APIs (Server-Side Secrets):** OpenAI Vision API (optional primary), Google Gemini API (fallback), SerpApi Google Lens API (optional online check)
- **Deployment:** Vercel (`frontend/dist` static bundle + `api/index.py` Python serverless entry via `vercel.json`)

---

## Project Structure

```text
Safeshare/
├── api/
│   └── index.py                  # Vercel serverless FastAPI entrypoint (/tmp SQLite)
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   │   ├── providers/        # Swappable OpenAI & Gemini vision providers + router
│   │   │   └── validators.py     # PAN, Aadhaar Verhoeff, GSTIN & Indian ID validators
│   │   ├── api/
│   │   │   └── safeshare_v2.py   # Primary /api/v2 routes (detect, online check, history, settings)
│   │   ├── models/               # SQLAlchemy models (ScanHistory, OnlineCheckCache, AppSetting)
│   │   ├── config.py             # Pydantic settings (.env loader)
│   │   └── main.py               # Local FastAPI dev app entrypoint
│   └── requirements.txt          # Full local backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/           # MaskCanvas, Navbar, OnlineCheckView, HistoryView, Modals, Logo
│   │   ├── services/api.ts       # Typed Axios client for /api/v2
│   │   ├── utils/                # canvasMasker, ocrVerifier, pdfAuditReport, docThemes
│   │   └── App.tsx               # Main 6-step protection workflow
│   ├── package.json
│   └── vite.config.ts            # Dev server on :5173 with /api proxy -> 127.0.0.1:8000
├── .env.example                  # Environment variables template
├── requirements.txt              # Minimal Vercel serverless Python dependencies
├── run_safeshare.py              # One-command local launcher (Backend + Frontend)
└── vercel.json                   # Vercel build & /api rewrite config
```

---

## Prerequisites

Ensure the following tools are installed on your machine:

- **Git**
- **Python 3.10+** (`python --version`)
- **Node.js 18+** & **npm** (`node -v`, `npm -v`)
- At least one Vision AI API key:
  - **Google Gemini API key** (`GEMINI_API_KEY` — free tier supported, toggleable in **Settings**), **or**
  - **OpenAI API key** (`OPENAI_API_KEY`)
- *(Optional)* **SerpApi API key** (`SERPAPI_API_KEY`) for automated Google Lens reverse image search in Step 6.

---

## Step-by-Step Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Chethan-L-07/Safe-share-.git
cd Safe-share-
```

### 2. Create a Python Virtual Environment & Install Backend Dependencies

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r backend/requirements.txt
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt
```

### 3. Install Frontend Dependencies

```bash
npm --prefix frontend install
```

### 4. Configure Environment Variables

Copy the template file `.env.example` to `.env` in the repository root and add your keys:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
# Primary Vision AI (leave blank if you only use Gemini fallback)
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini

# Gemini Vision Fallback (toggle ON inside the app's Settings modal)
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: SerpApi for Step 6 Online Exposure Check
SERPAPI_API_KEY=your_serpapi_api_key_here
PUBLIC_BASE_URL=

# App Secret & Local SQLite Database
SECRET_KEY=change_this_to_a_random_secret_string
DATABASE_URL=sqlite:///./safeshare.db
```

> **Tip:** Never commit your `.env` file or API keys to Git. `.gitignore` already excludes `.env`.

### 5. Run the Application Locally

Start both the FastAPI backend (`http://127.0.0.1:8000`) and the Vite React frontend (`http://localhost:5173`) with a single command from the root directory:

```bash
python run_safeshare.py
```

Once started:

- **Frontend UI:** [http://localhost:5173](http://localhost:5173)
- **Backend API Docs (Swagger):** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

*(If you only configured `GEMINI_API_KEY` without an `OPENAI_API_KEY`, click **Settings** in the top-right navbar and turn **Gemini fallback** ON before uploading a document.)*

<details>
<summary>Alternative: Run Backend and Frontend in Separate Terminals</summary>

**Terminal 1 (Backend):**

```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 (Frontend):**

```bash
cd frontend
npm run dev
```

</details>

---

## Production Build & Vercel Deployment

### Verify Frontend Production Build

```bash
npm --prefix frontend run build
```

This runs TypeScript checks (`tsc`) and outputs the production bundle to `frontend/dist`.

### Deploying to Vercel

This repository is preconfigured with `vercel.json`:

- **Build Command:** `npm --prefix frontend install && npm --prefix frontend run build`
- **Output Directory:** `frontend/dist`
- **API Rewrite:** `/api/*` and `/health` route to `api/index.py` (uses root `requirements.txt` and `/tmp/safeshare.db` in Vercel serverless environments).

Add the same environment variables (`GEMINI_API_KEY`, optional `OPENAI_API_KEY`, `SERPAPI_API_KEY`, and `GEMINI_FALLBACK_DEFAULT=true` if using Gemini by default) in **Vercel Dashboard -> Project Settings -> Environment Variables**, then deploy from GitHub or via the Vercel CLI.

---

## Troubleshooting

- **"Primary AI provider is not configured, and Gemini fallback is off":**
  Open **Settings** in the SafeShare navbar and toggle **Gemini fallback** ON (if using `GEMINI_API_KEY`), or provide a valid `OPENAI_API_KEY` in `.env` and restart `run_safeshare.py`.
- **`npm run dev` or port `5173` / `8000` already in use:**
  Close any existing terminal/background process listening on ports `5173` or `8000` before running `python run_safeshare.py`.
- **Large (>3.5 MB) uploads on Vercel:**
  SafeShare automatically resizes oversized uploads client-side before sending to stay cleanly below Vercel's 4.5 MB serverless request limit while keeping full-resolution rendering in the browser canvas.
