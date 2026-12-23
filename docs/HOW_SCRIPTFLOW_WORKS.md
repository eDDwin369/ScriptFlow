# How ScriptFlow Works — Visual Architecture & Tech Stack Guide

This guide explains how **ScriptFlow** works in plain English, along with visual flowcharts and the full technology stack.

---

## 1. Complete Technology Stack

| Part | Technology | What It Does |
|---|---|---|
| **Frontend UI** | **Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS** | Renders the Landing Page, Login/Register, Dashboard, and Editor. Hosted on **Vercel**. |
| **Screenplay Editor** | **Tiptap / ProseMirror** | Structured screenplay editor (`Scene Heading`, `Action`, `Character`, `Dialogue`, `Parenthetical`, `Transition`, `Shot`, `Note`). |
| **Editor & Server State** | **Zustand** + **TanStack Query** | Zustand tracks toolbar/UI state; TanStack Query caches API data. |
| **Malayalam Engine** | **`@scriptflow/screenplay-engine`** | Pure TypeScript package for `Intl.Segmenter` Malayalam grapheme counting, scene/character extraction, and Manglish transliteration. |
| **Voice Dictation** | **Browser Web Speech API (`ml-IN` / `en-IN`)** | Live speech-to-text typing in Chrome and Edge. |
| **Offline Backup** | **IndexedDB** | Saves drafts locally in your browser so unsynced work survives refreshes or internet drops. |
| **Backend API** | **NestJS (Node.js, TypeScript)** | Modular REST API (`/api/v1`) with `helmet` security headers, rate limiting, and Zod validation. Hosted in **Docker** on **Render**. |
| **Authentication** | **Better Auth** | Manages sign-up, login, password reset, and secure HTTP-only session cookies. |
| **Database** | **PostgreSQL (Neon) + Drizzle ORM** | Stores users, sessions, projects, scripts (`JSONB`), versions, scenes, characters, exports, and subscriptions. |
| **PDF Generation** | **Playwright + Chromium** | Renders formatted A4 Malayalam HTML/CSS into crisp PDFs without breaking Malayalam conjuncts or chillus. |
| **File Storage** | **Backblaze B2 (S3-compatible)** | Stores exported PDFs privately and serves 15-minute signed download URLs. |
| **Payments (Pro Plan)** | **Razorpay** | Handles Pro subscriptions and HMAC-verified webhooks. |

---

## 2. Overall System Architecture

```mermaid
flowchart LR
    User["Writer Browser (Chrome / Edge)"]
    Vercel["Vercel: Next.js Frontend (apps/web)"]
    Render["Render Docker: NestJS API (apps/api)"]
    Neon["Neon: PostgreSQL Database"]
    B2["Backblaze B2: Private PDF Storage"]

    User -->|"1. Opens app UI"| Vercel
    User -->|"2. API calls + Login Cookies (/api/v1/*)"| Render
    Render -->|"3. Reads & writes data (Drizzle ORM)"| Neon
    Render -->|"4. Uploads PDF & creates signed URL"| B2
    User -->|"5. Downloads PDF directly"| B2
```

---

## 3. How Writing, Manglish, Voice & Autosave Work

```mermaid
flowchart TD
    Type["Writer Types, Uses Manglish (Ctrl+M), or Speaks (Dictate)"]
    IME{"OS IME Composing?"}
    Tiptap["Tiptap / ProseMirror Updates Screenplay Block"]
    LocalDB["Save Immediately to Browser IndexedDB (dirty = true)"]
    Wait["Wait 1.5s After Typing Stops"]
    Online{"Internet Online?"}
    Offline["Stay in Offline Queue (Retry with Backoff)"]
    API["PUT /api/v1/scripts/:id/content (with expectedRevision)"]
    RevCheck{"Server Revision Matches?"}
    Saved["Save JSONB + Increment Revision -> Status: Saved"]
    Conflict["409 REVISION_CONFLICT -> Show Recovery Banner"]

    Type --> IME
    IME -->|"Yes: Do not interrupt"| Type
    IME -->|"No"| Tiptap
    Tiptap --> LocalDB
    LocalDB --> Wait
    Wait --> Online
    Online -->|"No"| Offline
    Online -->|"Yes"| API
    API --> RevCheck
    RevCheck -->|"Yes"| Saved
    RevCheck -->|"No"| Conflict
```

### Step-by-Step:
1. **Typing / Manglish / Dictate:**
   - **Normal / OS Malayalam IME:** Tiptap checks `view.composing` so Malayalam conjuncts and vowel signs are never interrupted.
   - **Built-in Manglish (`Ctrl + M`):** Typing English letters shows up to 5 Malayalam word suggestions near the cursor (`↑`/`↓` to move, `Enter`/`Space` to select).
   - **Voice Dictation (`Dictate`):** Captures speech in `ml-IN` or `en-IN` and inserts finalized phrases at your cursor.
2. **Instant Local Save (IndexedDB):** Every edit is saved in your browser's IndexedDB immediately so refreshing or losing Wi-Fi never loses your writing.
3. **Cloud Sync & Conflict Protection:** 1.5 seconds after you stop typing, the script is sent to NestJS with `expectedRevision`. If another tab edited the script first, the server returns `409 REVISION_CONFLICT` instead of silently overwriting your work.

---

## 4. How Malayalam PDF Export Works

```mermaid
flowchart TD
    Click["Writer Clicks Export -> Generate & Download PDF"]
    Auth["AuthGuard Checks Session Cookie & Script Ownership"]
    Fetch["Load Script JSONB from Neon PostgreSQL"]
    Engine["@scriptflow/formatting-engine: Convert JSONB to A4 HTML + Print CSS"]
    Notes{"Include Writer Notes?"}
    Filter["Exclude Note Blocks (Default)"]
    Playwright["Playwright Launches Headless Chromium (SSRF Allowlist Active)"]
    PDF["Chromium Shapes Noto Sans Malayalam & Prints A4 PDF Buffer"]
    Upload["Upload PDF to Backblaze B2 Private Bucket"]
    Record["Save Export Record (status = completed) in PostgreSQL"]
    Sign["Generate 15-Minute Signed Download URL"]
    Download["Browser Opens Signed URL & Downloads PDF"]

    Click --> Auth
    Auth --> Fetch
    Fetch --> Notes
    Notes -->|"No (Default)"| Filter
    Notes -->|"Yes"| Engine
    Filter --> Engine
    Engine --> Playwright
    Playwright --> PDF
    PDF --> Upload
    Upload --> Record
    Record --> Sign
    Sign --> Download
```

---

## 5. How Authentication & Security Work

```mermaid
flowchart LR
    Login["User Submits Email + Password"]
    BA["Better Auth (/api/v1/auth/*)"]
    Hash["Verify Password Hash (scrypt) in Neon accounts table"]
    Cookie["Create Session Row in Neon & Set HTTP-Only Cookie"]
    Guard["Protected Route Request -> AuthGuard Validates Cookie"]
    Owner["Service Verifies projects.ownerId === user.id"]

    Login --> BA
    BA --> Hash
    Hash --> Cookie
    Cookie --> Guard
    Guard --> Owner
```

- **HTTP-Only Cookies:** Browser JavaScript cannot read the session cookie (protects against XSS).
- **Rate Limiting & Helmet:** Auth (`60 req / 15 min`), PDF export (`20 req / 15 min`), and general API (`300 req / min`) are rate-limited, with `helmet` security headers enabled.
- **Ownership Checks:** Every project, script, scene, character, version, and export endpoint verifies ownership on the backend.
