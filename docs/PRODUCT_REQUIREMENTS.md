# ScriptFlow — Product Requirements Document (PRD)

## 1. Product Overview

**ScriptFlow** is a specialized screenwriting SaaS platform designed primarily for Malayalam film writers, aspiring filmmakers, independent writers, and production professionals. It supports Malayalam-first writing alongside English and Malayalam-English mixed dialogue.

Unlike generic word processors, ScriptFlow understands screenplay structure (`sceneHeading`, `action`, `character`, `dialogue`, `parenthetical`, `transition`, `shot`, `note`) and automates formatting so writers can focus on storytelling.

### Core Differentiators
1. Malayalam-first screenplay editor with full Unicode UTF-8 support (conjuncts, chillus, vowel signs, IME composition safety).
2. Seamless Malayalam-English mixed dialogue writing.
3. Automatic keyboard-driven screenplay formatting with manual override.
4. Scene-based navigation and scene manager.
5. Character management and scene-character tracking.
6. Reliable cloud autosave with IndexedDB offline persistence and optimistic concurrency recovery.
7. Immutable document version history separate from autosave.
8. Professional A4 PDF export with embedded Malayalam fonts via Playwright/Chromium.
9. Configurable screenplay formatting templates (default: *Malayalam Film Screenplay*).
10. Freemium subscription model (Free & Pro via Razorpay).

*Note: AI features are explicitly out of scope for the MVP and deferred to a future release.*

---

## 2. Target Audience & Personas

- **Independent Malayalam Screenwriter**: Writes feature film scripts in Malayalam Unicode using desktop/mobile IMEs; needs distraction-free writing, reliable autosave, and clean A4 PDF output for producers and actors.
- **Bilingual / New-Gen Filmmaker**: Writes Malayalam-English mixed dialogue and English sluglines/transitions; needs fast keyboard-driven element switching.
- **Aspiring Writer**: Starts with the Free tier (up to 2 active projects) and upgrades to Pro when managing multiple scripts or needing unlimited version history and custom templates.

---

## 3. Functional Requirements

### 3.1 Authentication & Onboarding
- Email/password registration, login, logout, email verification, password reset.
- Google OAuth (secondary to email auth).
- Simple onboarding: writer name, preferred language (`ml` default), optional writing experience, preferred template.

### 3.2 Dashboard & Project Management
- Sidebar navigation: Dashboard, My Projects, Recent Scripts, Templates, Trash, Settings.
- Create screenplay modal: Title, Language (default: Malayalam), Template (default: Malayalam Film Screenplay), Project Type.
- Soft deletion (Trash) and restoration for projects and scripts.
- Project limits enforced server-side (Free: max 2 active projects).

### 3.3 Screenplay Editor (Core)
- Built on **Tiptap / ProseMirror** with custom screenplay node types:
  - `sceneHeading`, `action`, `character`, `dialogue`, `parenthetical`, `transition`, `shot`, `note`.
- Keyboard-driven automatic transitions on `Enter`:
  - `sceneHeading` → `action`
  - `action` → `action`
  - `character` → `dialogue`
  - `dialogue` → `action`
  - `parenthetical` → `dialogue`
  - `transition` → `sceneHeading` (configurable)
- Manual element conversion via toolbar or keyboard shortcuts.
- IME composition safety: never mutate or transform text during active `compositionstart`..`compositionend`.
- Focus mode (collapses left & right sidebars), Page View toggle, Zoom controls.

### 3.4 Autosave & Data Reliability
- Immediate editor state update + local IndexedDB persistence.
- ~1.5s debounced cloud save (`PUT /api/v1/scripts/:id/content`).
- Offline pending-save queue with exponential backoff retries.
- Revision-based optimistic concurrency (`expectedRevision`); `409 REVISION_CONFLICT` triggers user recovery UI (compare/recover, never silent overwrite).
- Save status indicators: `Saving...`, `Saved`, `Offline`, `Save failed`, `Sync conflict`.

### 3.5 Scene & Character Management
- Left sidebar: searchable scene list, character list, add scene action.
- Scene Manager: scene number, heading, location, interior/exterior, time of day, summary, characters, reordering.
- Character Manager: name, aliases, age, description, character arc, associated scenes.

### 3.6 Version History
- Separate from autosave; snapshots created periodically (~10 min active writing), before restores, and on manual save points.
- Restoring preserves current state as a new snapshot before applying the target snapshot.

### 3.7 PDF Export
- Pipeline: `Structured JSON → Screenplay Renderer → HTML/CSS → Playwright Chromium → PDF → Cloudflare R2`.
- Default A4 page size, Noto Sans Malayalam font, page numbers, optional title page & scene numbering.
- Page-break rules: keep character cues with dialogue, avoid stranded scene headings.

### 3.8 Subscriptions & Entitlements
- **Free**: Max 2 active projects, core editor, Malayalam typing, basic formatting, cloud autosave, basic PDF export, 30-day version history.
- **Pro** (₹149/month, ₹1,499/year — configurable): Unlimited projects, advanced formatting, unlimited version history, advanced PDF export, DOCX export (future), custom templates, priority support.
- Server-side entitlement checks and idempotent Razorpay webhook handling.

---

## 4. Non-Functional Requirements

- **Typography & Rendering**: Strict UTF-8 Unicode; `Intl.Segmenter` for grapheme-safe operations; zero legacy ASCII Malayalam font encodings.
- **Performance**: Smooth editing for 100+ page screenplays; memoized sidebars; incremental metadata sync.
- **Security**: Better Auth HTTP-only cookie sessions, ownership checks on every endpoint, Zod/class-validator input validation, rate limiting, signed URLs for R2 downloads, audit logging.
- **Responsiveness**: Desktop-first workspace; tablet/mobile support with collapsible sidebars and no horizontal overflow.
