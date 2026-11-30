# DESIGN.md — Mr.Doc Health Copilot

Single source of truth for UI/Visual design and Technical architecture. Read this before modifying UI, styles, flows, or backend endpoints.

---

## 1. Overview, Goals & Non-Goals

**What Mr.Doc is:** A multilingual personal AI health copilot (`EN`, `HI`, `TE`, `TA`) that turns medical reports, prescriptions, and lab tests into plain-language explanations with an animated chibi doctor guide, voice interaction, 3D anatomy viewer, family profiles, and encrypted account/Supabase sync.

**Goals:**
- Calm, high-trust healthcare UI in light and dark modes with reduced-motion and larger-reading-text accessibility.
- Safe medical transcription: preserve original scripts, flag unclear/conflicting fields for user review, and never fabricate clinical values.
- Shared voice + chat + floating-assistant action routing with explicit user confirmation before persisting profile, reminder, or appointment writes.

**Non-Goals (Explicitly Out of Scope):**
- Clinical diagnosis, prescribing, or dose changes.
- Live ABDM/ABHA authentication or hospital appointment slot booking (ABHA transcription and appointment email/reminder prep only).
- Background push notifications when the browser tab is closed.

---

## 2. Design Principles

1. **Calm Clinical Clarity:** Soft mint-slate backgrounds, crisp white panels, and generous spacing reduce patient anxiety around lab numbers.
2. **Guided Over Guessing:** Unclear OCR values, missing appointment slots, or ambiguous targets trigger targeted review steps (`guide-engine.js`) rather than silent assumptions.
3. **Motion With Restraint:** Every interaction stays within `90ms–400ms`, respects `prefers-reduced-motion: reduce`, and keeps high-frequency typing/navigation snappy.
4. **Accessible by Default:** Visible `:focus-visible` outlines (`3px`), `>= 44px` interactive targets in assistant/workbench controls, and semantic status labeling.

---

## 3. Color Palette

| Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| Background (`--bg`) | `#f4f6f5` | `#111a20` | App canvas |
| Surface / Panel (`--panel`) | `#ffffff` | `#1a272f` | Cards, top bar, drawer, modals |
| Primary Text (`--ink`) | `#17323a` | `#e8f0f4` | Headings, body copy |
| Muted Text (`--mut`) | `#6a8289` | `#a9bac4` | Labels, timestamps, hints |
| Primary Accent (`--acc`) | `#2aa7a0` | `#63c4ba` | Primary actions, active highlights, `--me` (`#2aa7a0` / `#286d70`) |
| Secondary Accent (`--acc2`) | `#3b8fd8` | `#79b8eb` | Info accents, gradient companion buttons |
| Border / Divider (`--line`) | `#d9e8e6` | `#354852` | Card borders, dividers, inputs |
| Primary Button Gradient | `#168f85` → `#2aa7a0` → `#45b9a7` | `#176eac` (workbench submit) | `.btn-pri` CTA fill |
| Error / Alert | `#b32939` | `#ff8a80` | Inline validation & error states |
| Guide Backdrop / Path | `rgba(15, 23, 30, 0.34)` + `#0b0f14` dashed path | Same (`blur(6px)`) | Spotlight overlay (`guide-overlay.css`) |

*(Theme switches via `html[data-theme="light" | "dark"]` persisted in `localStorage["mrdoc-theme"]`.)*

---

## 4. Typography

- **Primary UI Font:** `"Plus Jakarta Sans"`, `"Noto Sans Telugu"` (loaded from Google Fonts), falling back to `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (entry/cards also use `"Manrope"`).
- **Scale & Weights:**
  - App body default: `14.5px` / line-height `1.5` (`400` weight).
  - Brand title (`.brand-title`): `17px`, weight `700`, `0.2px` tracking.
  - Record card body: `13.5px` / `1.5`.
  - Labels & helper notes (`.note`, `label`): `12px`, `--mut` color.
  - Status/record pills (`.rec-tag`): `11px`, weight `700`, uppercase.

---

## 5. Spacing, Layout & Breakpoints

- **Layout Shell:** Fixed `52px` `.top-bar` header (`padding: 0 16px`), collapsible navigation drawer (`#drawer`), and scrollable `.page-view` panels with `overscroll-behavior-y: contain`.
- **Border Radii:** Inputs `10px` (workbench `8px`), icon/header buttons `9px`, cards (`.card-box`, `.rec-card`, `.dropzone`) `14px`, workbench shell `16px`, pills & round chat CTA `99px` / `50%`.
- **Spacing Scale:** Core gaps `4px`, `6px`, `8px`, `10px`, `12px`, `16px`, `18px`, `24px`.
- **Breakpoints (`styles.css`, `assistant.css`):** `380px`, `480px`/`500px`/`520px`, `600px`/`640px` (mobile), `700px`, `860px` (tablet/drawer threshold), `950px`, `1100px`.

---

## 6. Components, Imagery & Motion

- **Buttons:**
  - `.btn-pri`: teal gradient + subtle top inset highlight; `:hover` lifts `translateY(-1px)` + `brightness(1.04)`; `:active` scales `0.985` (or `0.96` via `motion-tokens.css`).
  - `.btn-sec`: bordered panel button; `:hover` subtle shadow `0 3px 10px rgba(23, 50, 58, 0.07)`.
  - Disabled buttons: `opacity: 0.6; cursor: wait` (workbench).
- **Inputs & Dropzones:** `1px solid var(--line)`, `border-radius: 10px`, `padding: 8px 12px`, focus border switches to `var(--acc)`. `.dropzone` uses `2px dashed var(--line)` (`#f2fbfa` fill on drag/hover).
- **Cards & Modals:** `1px solid var(--line)`, `14px` radius, `18px` padding. Modals (`.appointment-guide-dialog`, `.reminders-dialog`, `.signout-confirm-card`) enter with `260ms` spring settle; popovers use `transform-origin: top right` (`180ms`).
- **Character & 3D Imagery:** Layered 2D sprites (`assets/h_*.png`, `assets/b_*.png`) driven by `app.js`; floating helper (`entry/assets/assistant/idle.png`); 3D anatomy (`body3d.js` + `assets/anatomy/human-xray-preview.glb`); optional `?preview3d=1` GLB stage (`mrdoc3d.js` + `assets/mrdoc-v2.glb`).
- **Motion Tokens (`motion-tokens.css`):**
  - Durations: `--motion-instant: 0ms`, `--motion-fast: 110ms`, `--motion-base: 220ms`, `--motion-slow: 360ms`, `--motion-shake: 400ms`, `--stagger-step: 40ms`.
  - Easing: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-in-out: cubic-bezier(0.45, 0, 0.55, 1)`, `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`.

---

## 7. Accessibility & UI Do's / Don'ts

- **Accessibility:** Keyboard-navigable controls, `aria-live="polite"` status text, `3px solid #1b93ba` `:focus-visible` ring on assistant controls, `>= 44px` tap height on workbench buttons/inputs, larger-text toggle (`settings-reader-toggle`), and full `@media (prefers-reduced-motion: reduce)` override.
- **Do:** Use CSS variables (`--bg`, `--panel`, `--ink`, `--acc`, `--line`) so dark mode updates automatically; follow `ui-sdk` skill + `https://ui-sdk.dev/web.md` when using `@ui-sdk/*`.
- **Don't:** Hardcode light-only `#fff`/`#000` colors without `html[data-theme="dark"]` overrides, skip reduced-motion fallbacks, or auto-click final Save/Submit actions during guided flows.

---

## 8. Technical Architecture & Stack

```mermaid
flowchart LR
    UI["entry/ + Mr.Doc HTML + app.js"] -->|"REST JSON / CSRF Cookie"| API["server.py (ThreadingHTTPServer)"]
    UI -->|"Voice / Guided Turns"| CTRL["assistant-controller.js + voice-actions.js"]
    CTRL -->|"POST /api/assistant"| PLAN["assistant_service.py"]
    API -->|"OCR & Chat"| AI["Google Gemini / Anthropic Claude"]
    API -->|"Secondary OCR"| OCR["unlimited_ocr.py -> vLLM GPU"]
    API -->|"TTS / STT"| VOICE["Sarvam AI (.tts_cache) / Gemini TTS"]
    API -->|"Auth, DB & Files"| STORE["supabase_client.py / Encrypted SQLite"]
```

- **Frontend:** Vanilla HTML/CSS/ES modules (`app.js`, `entry/`, `guide-engine.js`, `body3d.js`, Three.js vendor) + `ui-sdk` web components — zero bundler overhead, instant reload.
- **Backend:** Pure Python (`server.py`, `assistant_service.py`, `unlimited_ocr.py`, `supabase_client.py`) using stdlib `ThreadingHTTPServer`, `cryptography` for encrypted local storage, and `sarvamai` for streaming/cloned TTS.
- **Database & Storage:** Guest mode uses `localStorage`; authenticated accounts use encrypted local SQLite or Supabase Postgres + Storage buckets (`medical-records`, `profile-avatars`).

---

## 9. Data Models & Key APIs

- **Supabase Postgres (`supabase/migrations/`):** `profiles`, `user_data`, `family_members`, `uploaded_files`, `medical_records`, `chats` (with `assistant_state` jsonb), `health_items`, `reminders`, `appointments` (with `reminder_minutes` `0|60|120`, `reminder_fired_at`). All owner-scoped via `auth.users` + RLS.
- **Clinical Payloads:** FHIR-style `Bundle` (`DocumentReference`, `Patient`, `Condition`, `Observation`, `MedicationRequest`) normalized in `health-data.js`.
- **Core Endpoints (`server.py`):**
  - `GET /` → redirects to `/entry/index.html`; `GET /api/sample-records`
  - `POST /api/chat`, `POST /api/assistant` (planned actions + `ui_cards`), `POST /api/analyze-record`, `POST /api/translate-record`, `POST /api/analyze-abha`
  - `POST /api/tts`, `POST /api/tts/stream`, `POST /api/transcribe`
  - `GET/POST /api/auth/*`, `/api/account/data`, `/api/files/*`, `/api/appointments/*`

---

## 10. Key Flows, Error Handling & Security

- **Document Upload Flow:** File validated client & server side (PNG/JPEG/WebP/PDF, `<= 10 MB`) → Gemini Vision structured OCR (+ optional `Unlimited-OCR` comparison) → low-confidence/conflicting items flagged for review → saved to state/Storage. Failed uploads retain the file for one-click retry without locking the UI.
- **Guided Voice/Assistant Flow:** Utterance/text → `assistant_service.py` plan (`version: 1`, `<= 12` actions) → stale-chat / busy guards in `assistant-controller.js` → `guide-engine.js` highlights fields/buttons without auto-submitting final saves.
- **Error Handling:** API key failover across comma-separated `GEMINI_API_KEY` values on HTTP 429/errors; provider errors sanitize/omit credentials from logs and responses; TTS falls back Sarvam → Gemini TTS → browser Web Speech.
- **Security:** Static allowlist in `Handler.send_head()` blocks dotfiles (`.env`, `.git`) and non-public paths; CSRF token header (`X-CSRF-Token`) + `X-MrDoc-Account` tab-mismatch (`409`) checks protect mutations; PKCE OAuth for Google/GitHub/Twitter; optional `AUTH_COOKIE_SECURE=true` for HTTPS.
