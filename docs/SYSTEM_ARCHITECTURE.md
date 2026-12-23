# ScriptFlow — System Architecture

## 1. Architectural Style

ScriptFlow is built as a **Modular Monolith** inside a **pnpm + Turborepo** monorepo. This avoids premature microservice complexity while enforcing strict module boundaries between the frontend, backend API, and framework-agnostic domain packages.

```text
scriptflow/
├── apps/
│   ├── web/                    # Next.js (App Router), React, Tailwind, shadcn/ui, Tiptap
│   └── api/                    # NestJS REST API, Better Auth, Drizzle, Playwright PDF
├── packages/
│   ├── screenplay-engine/      # Pure TS: document model, parser, extractors, stats, renderer
│   ├── editor-extensions/      # Tiptap/ProseMirror nodes, keymaps, IME-safe plugins
│   ├── formatting-engine/      # Configurable templates & page/element formatting rules
│   ├── shared-types/           # Shared TypeScript interfaces & DTO types
│   ├── validation/             # Shared Zod schemas for API & forms
│   └── database/               # Drizzle ORM schema, client, and Drizzle Kit migrations
├── docs/                       # Architecture, PRD, DB, API, Roadmap, Status
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

---

## 2. Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | Next.js (App Router), React, TypeScript | SSR/CSR flexibility, strong routing, ecosystem |
| Styling & UI | Tailwind CSS, shadcn/ui, Lucide icons | Editorial, minimal, accessible design system |
| Editor | Tiptap / ProseMirror | Structured node schema, transaction control, IME support |
| State | Zustand (editor) + TanStack Query (server) | Avoids React re-render bottlenecks on large scripts |
| Backend | NestJS (Node.js, TypeScript) | Modular DI architecture, guards, pipes, OpenAPI |
| Database | PostgreSQL + Drizzle ORM + Drizzle Kit | Type-safe SQL, JSONB support, clean migrations |
| Auth | Better Auth | Secure cookie sessions, email verification, OAuth |
| Storage | Cloudflare R2 (S3-compatible) | Zero-egress object storage for PDF/DOCX exports |
| PDF Engine | Playwright + Chromium | Accurate HarfBuzz/Skia shaping for Malayalam Unicode |
| Payments | Razorpay | Indian SaaS billing (INR, UPI/cards/subscriptions) |
| Testing | Vitest, RTL, Supertest, Playwright E2E | Unit, integration, API security, and browser/IME tests |

---

## 3. Core Architectural Boundaries

### 3.1 Framework-Agnostic Screenplay Engine
`packages/screenplay-engine` and `packages/formatting-engine` have **zero dependencies** on React, Next.js, or NestJS. Both `apps/web` (for live editor stats, scene/character extraction, and previews) and `apps/api` (for server-side validation, scene/character sync, and HTML-to-PDF rendering) import these packages directly.

### 3.2 Backend Modular Monolith (`apps/api`)
NestJS modules are organized by domain:
- `auth` — Better Auth integration, session guards, current-user decorator
- `users` — Profile & preferences
- `projects` — Project CRUD, soft delete, ownership & plan limit enforcement
- `scripts` — Script CRUD, optimistic concurrency (`PUT /content`), statistics
- `scenes` — Scene metadata & reordering
- `characters` — Project character bible & scene associations
- `versions` — Immutable snapshots & safe restore
- `exports` — HTML rendering, Playwright PDF generation, R2 upload & signed URLs
- `subscriptions` — Razorpay checkout, idempotent webhooks, entitlement service
- `usage` — Usage tracking for plan limits

### 3.3 Data Flow: Autosave & Concurrency
1. User types in Tiptap → Zustand updates editor state immediately.
2. Content is written to **IndexedDB** (`idb`) keyed by `scriptId` with `baseRevision` and `dirty` flag.
3. A 1.5s debounced cloud sync sends `{ expectedRevision, content }` to `PUT /api/v1/scripts/:id/content`.
4. Backend executes an atomic conditional update: `WHERE id = :id AND revision = :expectedRevision`.
   - Match → increments `revision`, clears local `dirty` flag.
   - No match → returns `409 Conflict` (`REVISION_CONFLICT`), prompting recovery UI.
5. Offline edits remain in IndexedDB and flush via exponential backoff when connectivity returns.

### 3.4 Data Flow: PDF Export
1. Client requests `POST /api/v1/scripts/:id/export/pdf` with export options.
2. Backend verifies ownership & entitlements, creates an `exports` record (`pending`).
3. `screenplay-engine` + `formatting-engine` transform the script JSONB + template config into semantic HTML + print CSS (embedding `Noto Sans Malayalam`).
4. Playwright launches headless Chromium, renders HTML, and outputs A4 PDF buffer.
5. PDF is uploaded to Cloudflare R2; `exports` record is updated to `completed` with `storage_path`.
6. Client downloads via time-limited signed R2 URL from `GET /api/v1/exports/:id/download`.

---

## 4. Key Architecture Decisions & Trade-offs

1. **Modular Monolith vs Microservices**: Chosen to minimize operational overhead and share TypeScript types cleanly while keeping module boundaries strict. PDF export can be offloaded to BullMQ + Redis in Phase 4+ if concurrency demands it.
2. **Playwright PDF vs PDFKit/ReportLab**: Chosen because Chromium's HarfBuzz text shaper handles complex Malayalam conjuncts, chillus, and vowel signs accurately, whereas low-level PDF libraries frequently break Indic shaping.
3. **IndexedDB vs localStorage**: Screenplays can reach hundreds of pages (several MBs); `localStorage` is synchronous and capped at ~5MB, whereas IndexedDB is asynchronous and handles large structured documents reliably.
4. **Optimistic Concurrency vs Real-time CRDTs**: MVP targets single-writer reliability across tabs/devices. Revision-based optimistic locking is simple, deterministic, and prevents silent data loss without CRDT merge complexity.
