# DESIGN.md — Mr.Doc Health Copilot

Single source of truth for UI/Visual design and Technical architecture. Read this before modifying UI, styles, flows, or backend endpoints.

---

## 1. Overview, Goals & Non-Goals

**What Mr.Doc is:** A multilingual personal AI health copilot (`EN`, `HI`, `TE`, `TA`) that turns medical reports, prescriptions, and lab tests into plain-language explanations with an animated chibi doctor guide, voice interaction, 3D anatomy viewer, family profiles, and encrypted account/Supabase sync.

**Goals:**
- Calm, high-trust healthcare UI in light and dark modes with reduced-motion and larger-reading-text accessibility.
- Safe medical transcription: preserve original scripts, show a `Needs review` pill for low-confidence medicines without silently auto-correcting names, deduplicate display summaries cleanly without deleting stored records, and flag possible duplicate uploads.
- Shared voice + chat + floating-assistant action routing with explicit user confirmation before persisting profile, reminder, or appointment writes.

**Non-Goals (Explicitly Out of Scope):**
- Clinical diagnosis, prescribing, or dose changes.
- Live ABDM/ABHA authentication or hospital appointment slot booking (ABHA transcription and appointment email/reminder prep only).
- Read-only Android Health Connect wearable & third-party app sync (`#view-watch`) is supported in the Capacitor Android app; desktop web shows `—` placeholders.
- Background push notifications when the browser tab is closed.

---

## 2. Design Principles

1. **Calm Clinical Clarity:** Soft mint-slate backgrounds, crisp white panels (`1px solid var(--line)`), generous spacing, and centered feedback reduce patient anxiety around lab numbers.
2. **Guided Over Guessing:** Unclear OCR values, missing appointment slots, or ambiguous targets trigger targeted review steps (`guide-engine.js`) rather than silent assumptions.
3. **One Color Role Per Meaning:** Filled primary buttons use `#176eac`; teal (`#2aa7a0` / `#63c4ba`) is for accents, focus rings, and active/selected states; **red is strictly reserved for errors and destructive actions only** (never for dates, family selection badges, or eyebrow labels).
4. **Accessible by Default:** Minimum text floor (`12px` labels/helpers, `14px` body, `16px` inputs), `40px+` interactive control heights, visible `:focus-visible` rings (`3px`), `title` + `aria-label` tooltips on collapsed rail icons, and full `@media (prefers-reduced-motion: reduce)` support.

---

## 3. Color Palette & Status Semantics

| Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| Background (`--bg`) | `#f4f6f5` | `#111a20` | App canvas |
| Surface / Panel (`--panel`) | `#ffffff` | `#1a272f` | Cards, top bar, drawer, modals |
| Primary Text (`--ink`) | `#17323a` | `#e8f0f4` | Headings, body copy |
| Muted Text (`--mut`) | `#6a8289` | `#a9bac4` | Labels, timestamps, hints |
| Primary Button (`--signature`) | `#176eac` (`#145c91` hover) | `#176eac` (`#145c91` hover) | Filled `.btn-pri`, `.send`, `.form-btn`, `.ob-primary`, auth/landing CTAs |
| Accent / Focus / Selected (`--acc`) | `#2aa7a0` | `#63c4ba` | Focus outlines, active pills, selected borders + light tint + `✓` |
| Border / Divider (`--line`) | `#d9e8e6` | `#354852` (dashed `#627d8b`) | Card borders, inputs, dividers |
| Info Status | `#e9f2fb` / `#245e8a` | `#1e3b50` / `#c5e4ff` | Upcoming reminders, neutral tags |
| Success Status | `#e6f5ed` / `#16714d` | `#1e4034` / `#b5ebd0` | `Current` medicines, taken/normal states |
| Warning Status | `#fff2df` / `#915910` | `#49371d` / `#ffe0ac` | `Needs review`, `Possible duplicate`, `Not taken` |
| Error / Destructive | `#fff3f2` / `#c52b2b` | `#331d22` / `#ff8a80` | Errors and destructive actions only (`Remove`, `Sign out`) |
| Guide Backdrop / Path | `rgba(15, 23, 30, 0.34)` + `#0b0f14` dashed path | Same (`blur(6px)`) | Spotlight overlay (`guide-overlay.css`) |

*(Theme switches via `html[data-theme="light" | "dark"]` persisted in `localStorage["mrdoc-theme"]`.)*

---

## 4. Typography, Word Spacing & Date Rules

- **Primary UI Font:** `"Plus Jakarta Sans"`, `"Noto Sans Telugu"`, falling back to `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Apply `font: inherit` on `button, input, select, textarea, label` (no serif fallbacks; Sign In uses one uniform sans-serif family).
- **Text Size Floor:**
  - Labels & helper text (`.note`, `.foot`, `dt`, eyebrows, hints): `>= 12px`.
  - Body text, card copy & chat bubbles: `>= 14px`.
  - Inputs, selects & textareas (`input`, `select`, `textarea`): `>= 16px` (prevents mobile zoom).
- **Word Spacing & Naming:** Keep `letter-spacing: normal` on body copy, buttons, chips, and inline labels so adjacent words never collide. Always put a gap (`gap: 6px`) between medicine name and dose, and keep user-entered clinic/facility names in original typed casing (no `text-transform: uppercase`).
- **Unified Date & Time Format:** Use `formatDisplayDate()` and `formatDisplayTime()` (`en-IN`, e.g., `11 Dec 2026` / `Fri, 11 Dec, 2026 · 3:00 AM`) across Records, Timeline, My Health, Family Records, Reminders, and Appointments. Never print raw ISO dates or red text for dates.
- **Emergency Disclaimer:** Both chat footer and landing footer display: `"In an emergency, call 112 (or your local emergency number)."`

---

## 5. Spacing, Layout, Z-Index & Breakpoints

- **Layout Shell:** Fixed `52px` `.top-bar` header (with reserved slot `#top-page-nav` so controls never shift), collapsible navigation drawer (`#drawer`, showing `New chat` active only when on chat and `title` + `aria-label` tooltips when collapsed), and centered `.full-page-container` (`max-width: 1000px`) on scrollable pages with `96px` bottom clearance.
- **Spacing Scale:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`.
- **Border Radii:** Controls/inputs `8px`, cards/panels `12px`–`16px`, pills/toggles/avatars `999px`.
- **Breakpoints:** `480px` (compact mobile grids), `768px` (stacked chat & tablet adjustments), `1024px` (persistent desktop sidebar rail).
- **Z-Index Stacking Order:**
  1. Page content: `auto`
  2. Sidebar drawer & backdrop: `950–999`
  3. Floating assistant launcher (`.mda`): `9000` (elevated to `1190020` only during non-chat guided spotlights)
  4. Real modals & overlays (`#analysis-overlay`, `#health-qr-overlay`, `.ocr-review-overlay`, `.signout-confirm-overlay`, `#reminders-overlay`, `.action-confirm-overlay`, `#settings-overlay`): `10000–13010` (`#settings-overlay` `1190020`)
  5. Guided spotlight (`guide-overlay.css`): `1190000–1190010`
  6. Shared centered toast (`.app-status`): `1200000`

---

## 6. Reusable UI Patterns, Imagery & Motion

- **Buttons & Controls:** Filled primary CTA `.btn-pri` (`#176eac`), outlined secondary `.btn-sec`, `min-height: 40px` across all buttons, inputs, selects, and top-bar controls.
- **Toast (`notify()` / `.app-status`):** Single shared bottom-centered banner (`max-width: min(92vw, 420px)`), optional `"Undo"` action (`#status-action`) for destructive actions like deleting a chat.
- **ConfirmDialog (`confirmAction()`):** Reuses `.signout-confirm-overlay` + `.signout-confirm-card` for destructive confirmations (removing reminders, removing appointments, deleting family members with reports, signing out).
- **Empty States & Collapsibles:** Centered bordered empty cards (`.chat-empty-state` heading above a 2×2 `.chips-top` grid and composer, `.mh-empty`, `.reminder-center-empty`); native `<details>` + `"Show all"` toggles (6 medicines on My Health, 3 recent records + `"View all"`).
- **Cards, Selected States & Focus:** Selectable chips and cards (onboarding pills, condition chips, guidance cards, family cards) use `1px` borders, teal selected border + light tint + `✓`, and `3px solid var(--acc)` `:focus-visible` rings.
- **Character & 3D Imagery:** Layered 2D sprites (`assets/h_*.png`, `assets/b_*.png`); floating helper (`entry/assets/assistant/idle.png`); 3D anatomy (`body3d.js` fitting visible mesh bounds cleanly and showing body-part labels only for recorded areas, with a neutral document icon when no body area is recorded); optional `?preview3d=1` GLB stage (`mrdoc3d.js`).
- **Motion Tokens (`motion-tokens.css`):** Durations `0ms` / `110ms` / `220ms` / `360ms` / `400ms`, easings `--ease-out`, `--ease-in-out`, `--ease-spring`, with full `prefers-reduced-motion: reduce` fallbacks.

---

## 7. Technical Architecture & Stack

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

- **Frontend:** Vanilla HTML/CSS/ES modules (`app.js`, `entry/`, `guide-engine.js`, `body3d.js`, Three.js vendor) + `ui-sdk` web components (`https://ui-sdk.dev/web.md`).
- **Backend:** Pure Python (`server.py`, `assistant_service.py`, `unlimited_ocr.py`, `supabase_client.py`) using stdlib `ThreadingHTTPServer`, `cryptography` for encrypted local storage, and `sarvamai` for streaming/cloned TTS.
- **Database & Storage:** Guest mode uses `localStorage`; authenticated accounts use encrypted local SQLite or Supabase Postgres (`profiles`, `user_data`, `family_members`, `uploaded_files`, `medical_records`, `chats`, `health_items`, `reminders`, `appointments`) + Storage buckets (`medical-records`, `profile-avatars`).
- **Security:** Static allowlist in `Handler.send_head()` blocks dotfiles (`.env`, `.git`); CSRF (`X-CSRF-Token`) + `X-MrDoc-Account` tab-mismatch (`409`) protect mutations; API key failover sanitizes credentials; guide flows never auto-submit final saves.
