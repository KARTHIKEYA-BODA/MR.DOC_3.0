# 🩺 Mr.Doc – Personal AI Health Copilot

<div align="center">

  <img src="assets/welcome-doctor.png" alt="Mr.Doc Character Guide" width="280" style="border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.15);" />

  <h3><em>Your Warm, Multilingual Medical Record Companion &amp; Guided Health Assistant</em></h3>

  <p>
    <strong>Translating medical reports, prescriptions, and lab tests into plain, reassuring language across English, Hindi, Telugu, and Tamil.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white" alt="Python 3.10+">
    <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker&logoColor=white" alt="Docker Ready">
    <img src="https://img.shields.io/badge/AI_Vision-Google_Gemini-4285F4?style=flat&logo=google" alt="Gemini">
    <img src="https://img.shields.io/badge/AI_Model-Anthropic_Claude-D97706?style=flat&logo=anthropic" alt="Claude">
    <img src="https://img.shields.io/badge/Voice-Sarvam_AI_%26_Gemini_TTS-10B981?style=flat" alt="Sarvam AI & Gemini TTS">
    <img src="https://img.shields.io/badge/Data-FHIR--style_%26_Supabase-blue?style=flat" alt="FHIR-style record data and Supabase">
    <img src="https://img.shields.io/badge/Languages-EN_|_HI_|_TE_|_TA-orange?style=flat" alt="Languages">
  </p>
</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [How It Works](#-how-it-works)
- [Prerequisites & Dependencies](#-prerequisites--dependencies)
- [Quickstart: How to Run](#-quickstart-how-to-run)
- [Run with Docker](#-run-with-docker)
- [Configuration (.env)](#-configuration-env)
- [Voice & Guided Assistant](#-voice--guided-assistant)
- [Repository Structure](#-repository-structure)
- [API Endpoints Reference](#-api-endpoints-reference)
- [Running Tests](#-running-tests)
- [Privacy & Medical Disclaimer](#-privacy--medical-disclaimer)

---

## 🌟 Overview

**Mr.Doc** is a personal AI health copilot built to help patients and families make sense of prescriptions, blood tests, and discharge summaries without clinical jargon.

- **Welcome & Onboarding Entry (`/entry/index.html`):** Includes a guided first-visit intro, floating assistant, prescription demo walkthrough, and account sign-in or guest mode.
- **Multimodal Document OCR:** Reads PNG, JPEG, WebP, and PDF medical records (up to 10 MB) and structures medicines, dosages, lab values, and doctor questions.
- **Plain-Language Explanations:** Explains out-of-range lab markers and highlights items needing review instead of guessing unclear handwriting.
- **Multilingual Voice & Chat:** Responds in **English**, **Hindi (हिन्दी)**, **Telugu (తెలుగు)**, and **Tamil (தமிழ்)** with **Sarvam AI** streaming/cloned voice, **Gemini TTS**, and browser **Web Speech API** fallback.
- **Guided UI Navigation:** Interactive spotlight tutorials (`guide-engine.js`) walk users step-by-step through uploading reports, editing health profiles, setting reminders, and booking follow-up prep.
- **2D Animated Chibi Doctor & Optional 3D Stage:** Uses layered 2D expressions by default, with an interactive Three.js anatomy viewer (`body3d.js`) and an optional `?preview3d=1` GLB stage (`mrdoc3d.js`).
- **Guest Mode & Encrypted Account Storage:** Works locally in browser `localStorage` for guests, or with encrypted SQLite / **Supabase** (Auth, Postgres, and Storage) for signed-in accounts.

---

## ✨ Key Features

### 1. 🤖 Multimodal Document OCR & Review

- Accepts **PNG, JPEG, WebP, and PDF** files up to **10 MB**.
- Extracts structured fields:
  - Patient & clinician details, date, and clinic/hospital name.
  - Medication schedules (name, strength, timing/frequency such as `1-0-1`, duration, and instructions).
  - Diagnostic lab results with units, reference ranges, and status flags (`CRITICAL`, `HIGH`, `LOW`, `NORMAL`).
  - Self-care suggestions and questions to ask your doctor.
- Preserves original scripts on bilingual documents and flags low-confidence readings for manual review instead of silently guessing.
- Optional [Unlimited-OCR connector](docs/unlimited-ocr.md) (`unlimited_ocr.py`) supports an independent secondary pass from a separately hosted GPU vLLM OCR service, flagging discrepancies between readings.

### 2. 🗣️ Shared Voice, TTS & Guided Actions

- **Speech Output (TTS):** Supports **Sarvam AI** (`bulbul:v4-flash`, Spark / Calm / optional Cloned voice via `SARVAM_VOICE_ID`) with disk caching in `.tts_cache/`, falling back to **Gemini TTS** and browser **Web Speech API**.
- **Speech Input (STT):** Uses **Sarvam Saaras** (`saaras:v4`) when `SARVAM_API_KEY` is set, with Gemini transcription and browser speech recognition fallbacks.
- **Shared Action Router:** Chat, the live voice overlay, and the floating assistant share one controller (`assistant_service.py` + `assistant-controller.js` + `voice-actions.js`) to navigate pages, fill supported forms, manage family profiles, and guide final review/save actions.

### 3. 📋 FHIR-Style Bundles, Timeline & Print Summaries

- Generates a **FHIR-style JSON bundle** (`Bundle` with `DocumentReference`, `Patient`, `Condition`, `Observation`, and `MedicationRequest` resources) for each record and for My Health export/import backups (`health-data.js`).
- Compares dated lab results on the timeline only when patient name, test name, and recorded unit match.
- Builds print-friendly doctor-visit summaries and supports optional SMTP/IMAP appointment email workflows.

### 4. 🔐 Accounts, Encryption & Supabase Integration

- Supports local guest sessions (`localStorage`) as well as account sign-in via local encrypted SQLite (`cryptography`) or **Supabase Auth + Postgres + Storage** (`supabase_client.py`, `supabase/migrations/`).
- Uses CSRF-protected session cookies and per-account isolation. See [Accounts and deployment](docs/accounts-and-deployment.md).

---

## 🔄 How It Works

```mermaid
flowchart TD
    A[Patient / User] -->|Uploads Image/PDF, Types, or Speaks| B[Frontend: entry/ + app.js]
    B -->|REST / JSON / Audio| C[Python Server: server.py]

    C -->|Document OCR: GEMINI_API_KEY| D[Google Gemini Vision API]
    C -->|Optional second OCR pass| K[Unlimited-OCR GPU Service]
    C -->|Chat & Assistant Planner| E[Gemini or Anthropic API]
    C -->|Speech TTS / STT| F[Sarvam AI / Gemini TTS]
    C -->|Optional Account & File Sync| M[Supabase / Encrypted SQLite]

    D -->|Structured JSON| C
    K -->|Secondary Text Review| C
    E -->|Reply + Guided Plan| C
    F -->|MP3 / WAV / Transcript| C

    C -->|Record + FHIR-style Bundle + Audio| B
    B -->|Expressions, Voice & Guides| G[Chibi Doctor & Spotlight Overlay]
    B -->|Render Labs, Meds & 3D Anatomy| H[Dashboard & body3d.js]
```

---

## 📦 Prerequisites & Dependencies

- **Python 3.10+** (Docker image uses `python:3.12-slim`).
- **Modern Web Browser:** Chrome, Edge, Firefox, or Safari.
- **Node.js 18+** *(optional, for running the `.test.cjs` frontend test suite)*.
- **Python packages:**
  - `cryptography>=41.0.0` (encrypted account-data storage)
  - `sarvamai>=0.1.49` (optional, for Sarvam AI voice synthesis / cloning)
  - Optional PDF rendering for Unlimited-OCR: `pypdfium2>=4.30,<6` and `Pillow>=10.4,<13` (see [docs/unlimited-ocr.md](docs/unlimited-ocr.md)).

Install Python packages with:

```bash
pip install "cryptography>=41.0.0" "sarvamai>=0.1.49"
```

---

## ⚡ Quickstart: How to Run

### Step 1: Clone and Open the Project Directory

```bash
git clone https://github.com/KARTHIKEYA-BODA/MR.DOC_3.0.git
cd MR.DOC_3.0
```

### Step 2: Set Up Environment File (`.env`)

Copy `.env.example` to `.env`:

**On Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**On Windows (Command Prompt):**

```cmd
copy .env.example .env
```

**On macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and add your API keys (at minimum `GEMINI_API_KEY` for document OCR and AI chat).

> **Note:** You can start and explore the app without API keys, but uploading and analyzing new medical documents requires `GEMINI_API_KEY`.

### Step 3: Install Dependencies & Run the Server

```bash
pip install "cryptography>=41.0.0" "sarvamai>=0.1.49"
python server.py
```

You should see output similar to:

```text
Mr.Doc AI Health Copilot listening on 127.0.0.1:8000
Open http://localhost:8000 in this computer's browser.
Features: Multimodal OCR | FHIR-style record data | Multi-Language | Voice (Browser Speech)
Unlimited-OCR: not configured (Gemini-only reading)
```

### Step 4: Open in Your Browser

Visit:

```text
http://localhost:8000
```

---

## 🐳 Run with Docker

Mr.Doc includes a [Dockerfile](Dockerfile) and [docker-compose.yml](docker-compose.yml) with persistent volumes for `.tts_cache` and `/app/data`:

```bash
cp .env.example .env
docker compose up --build
```

Or build and run directly with Docker:

```bash
docker build -t mrdoc-copilot .
docker run -d --name mrdoc-copilot -p 8000:8000 --env-file .env mrdoc-copilot
```

---

## ⚙️ Configuration (`.env`)

See [.env.example](.env.example) for the complete template. Key variables:

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | _(None)_ | Google Gemini API key for document OCR, chat, and Gemini TTS (comma-separated keys supported for failover). |
| `GEMINI_MODEL` | `gemini-3-flash-preview` | Gemini model ID (`.env.example` sets `gemini-3.1-flash-lite`). |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Gemini TTS model for spoken replies when Sarvam is not used. |
| `GEMINI_TTS_VOICE` | `Puck` | Gemini TTS voice name. |
| `ANTHROPIC_API_KEY` | _(None)_ | Server-side Anthropic Claude API key for `/api/claude` proxy and chat fallback (never exposed to the client). |
| `CARELY_MODEL` / `ANTHROPIC_MODEL` | `claude-sonnet-5-5` | Default Anthropic model identifier. |
| `CLAUDE_PROXY_AUTH_TOKEN` | _(None)_ | Optional bearer token for non-session clients calling `/api/claude` or `/api/claude/messages`. |
| `CLAUDE_RATE_LIMIT_MAX` / `CLAUDE_RATE_LIMIT_WINDOW` | `30` / `60` | Per-user/token rate limit (requests per window in seconds) on `/api/claude*`. |
| `SARVAM_API_KEY` | _(None)_ | Sarvam AI API key for streaming TTS and Saaras speech-to-text. |
| `SARVAM_TTS_MODEL` | `bulbul:v4-flash` | Sarvam TTS model. |
| `SARVAM_STT_MODEL` | `saaras:v4` | Sarvam speech-to-text model. |
| `SARVAM_VOICE_ID` | _(None)_ | Optional Sarvam cloned voice ID for `"clone"` voice mode. |
| `PORT` | `8000` | HTTP server port. |
| `HOST` | `127.0.0.1` | Bind address (`0.0.0.0` in Docker / LAN deployments). |
| `MRDOC_PUBLIC_URL` | `http://localhost:8000` | Public origin used for OAuth callbacks and reset email links. |
| `SUPABASE_URL` | _(None)_ | Optional Supabase project URL for Auth, Postgres, and Storage. |
| `SUPABASE_PUBLISHABLE_KEY` | _(None)_ | Supabase publishable/anon key. |
| `SUPABASE_SECRET_KEY` | _(None)_ | Supabase service-role/secret key (server-side only). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | _(None)_ | Optional SMTP settings for password reset and appointment emails. |
| `UNLIMITED_OCR_URL` | _(None)_ | Optional external vLLM OCR endpoint for secondary review. |

---

## 🎙️ Voice & Guided Assistant

- **Shared voice & chat controller:** The chat box, voice microphone overlay, and floating assistant share one planner (`assistant_service.py`). Try commands like *"voice help"*, *"change my age to 55"*, *"add my mother"*, *"upload a report for my mother"*, *"set a medicine reminder"*, *"read my latest report"*, *"prepare doctor questions"*, *"fill ABHA card"*, or *"fill this form"* while a supported form is open.
- **Appointment flow:** Voice appointment scheduling collects date, time (with AM/PM clarification), hospital/clinic, visit purpose, and reminder window, then opens and guides you to **Save appointment**—only explicit user submission persists the appointment and reminder.
- **Reminders & alerts:** Appointment and medicine alerts run while Mr.Doc is open in the browser (browser notifications require permission; background push when closed is not implemented).
- **Safety boundaries:** Command parsing uses English (Telugu/Tanglish shortcut triggers are also supported for local navigation); voice filling never submits passwords, books real hospital slots, or verifies an ABHA account.

---

## 📂 Repository Structure

```text
MR.DOC_3.0/
├── Mr.Doc – Health Copilot (3).html   # Main workspace HTML shell
├── DESIGN.md                          # Visual design system, colors & UI rules
├── server.py                          # Python HTTP server, AI/OCR/TTS/Auth API router
├── assistant_service.py               # Shared assistant planner, guide & action backend
├── claude_proxy.py                    # Rate-limited server-side Anthropic Claude proxy
├── medicine_safety.py                 # Deterministic brand, shorthand & safety checks
├── supabase_client.py                 # Supabase Auth, Postgres & Storage client
├── unlimited_ocr.py                   # Optional secondary vLLM OCR client
├── app.js                             # Core frontend UI, chat, records & character logic
├── styles.css                         # Main workspace styling & dark/light themes
├── motion-tokens.css                  # Shared motion & transition tokens
├── account-session.js                 # Auth session, CSRF & cross-tab account sync
├── app-actions.js                     # Guided UI action executor
├── assistant-controller.js            # Frontend assistant state & turn controller
├── assistant-ui.js / assistant.css    # Assistant workbench & draft review cards
├── voice-tasks.js / voice-actions.js  # Voice intent router & task state machine
├── health-knowledge-pack.js           # Offline health FAQ & topic knowledge pack
├── local-intent-resolver.js           # Zero-latency deterministic intent & greeting resolver
├── guide-engine.js                    # Interactive spotlight tutorial engine
├── guide-overlay.js / .css            # Tutorial overlay & step highlight UI
├── guides-registry.js                 # Registered UI guide definitions
├── health-data.js                     # FHIR-style bundle import/export & normalization
├── body3d.js                          # Interactive 3D anatomy & bones viewer
├── mrdoc3d.js                         # Optional Three.js 3D doctor stage (?preview3d=1)
├── entry/                             # Welcome / Get Started experience & onboarding flow
├── assets/                            # Doctor sprites, anatomy models, Three.js vendor & GLBs
├── frames/outputs/                    # Rendered doctor intro/speech MP4 videos
├── docs/                              # Architecture, OCR, 3D pipeline & deployment docs
├── scripts/                           # Supabase schema & SQLite migration scripts
├── supabase/migrations/               # Database SQL migrations
├── tools/                             # Blender / GLB build & validation scripts
├── tests/                             # Python unittest & Node.js test suites
├── Dockerfile / docker-compose.yml    # Container build & Compose setup
└── .env.example                       # Environment variable template
```

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` or `/index.html` | Redirects to the Get Started entry screen (`/entry/index.html`). |
| `GET` | `/api/sample-records` | Returns clinical sample records with multilingual translations. |
| `POST` | `/api/claude/messages` (alias `/api/claude`) | Authenticated, rate-limited backend proxy for Anthropic Claude Messages API (JSON and SSE streaming). |
| `POST` | `/api/chat` | Streams or returns health copilot chat replies and voice audio. |
| `POST` | `/api/assistant` | Shared assistant planner for guided actions, drafts, and form handoff. |
| `POST` | `/api/analyze-record` | Analyzes uploaded medical images/PDFs or sample records into structured JSON + FHIR-style data. |
| `POST` | `/api/translate-record` | Translates extracted record summaries/fields into the target language. |
| `POST` | `/api/analyze-abha` | Transcribes a visible ABHA number/address from an uploaded card image (no ABDM verification). |
| `POST` | `/api/tts` & `/api/tts/stream` | Generates or streams speech audio (Sarvam AI / Gemini TTS). |
| `POST` | `/api/transcribe` | Transcribes recorded browser audio via Sarvam Saaras or Gemini. |
| `GET/POST` | `/api/auth/*`, `/api/account/data` | Session status, registration, OAuth, password reset, and encrypted account sync. |
| `GET/POST` | `/api/files/*` | Upload, list, signed-URL, download, and delete stored user documents. |
| `POST` | `/api/appointments/send-email`, `/api/appointments/check-email-replies` | Optional SMTP/IMAP appointment email helper endpoints. |

---

## 🧪 Running Tests

Run both the Python and Node.js test suites from the repository root:

```bash
python -m unittest discover -s tests -v
node --test tests/*.test.cjs
```

---

## 🔒 Privacy & Medical Disclaimer

- **Data handling:** Guest records and chat history stay in browser `localStorage` (not encrypted by the app). Signed-in account data uses encrypted local storage or your configured Supabase project. When AI features are invoked, document payloads and prompts are sent over HTTPS to your configured provider (Google Gemini, Anthropic, Sarvam AI, or optional Unlimited-OCR service).
- **Medical Disclaimer:** **Mr.Doc is an educational prototype and personal health copilot—NOT a certified medical device or clinical diagnostic tool.** It does not replace consultation, diagnosis, or treatment from a qualified clinician. Always verify extracted medicine names, dosages, and lab numbers against the original document and with your doctor. In a medical emergency, contact local emergency services immediately.

---

<div align="center">
  <sub>Built with ❤️ for accessible, transparent healthcare for everyone.</sub>
</div>
