# ScriptFlow — Development Roadmap

Development proceeds strictly in six sequential phases. Each phase must pass type checks, linting, and tests before advancing.

---

## Phase 1 — Foundation
- Initialize pnpm monorepo + Turborepo (`apps/web`, `apps/api`, `packages/*`).
- Configure PostgreSQL + Drizzle ORM + Drizzle Kit migrations (`packages/database`).
- Configure NestJS API with Swagger, Zod/class-validator, and structured error handling.
- Integrate Better Auth (email registration, login, logout, email verification, password reset, session guards).
- Build Next.js App Router shell, landing page, auth pages, onboarding, and dashboard layout.
- Implement Project CRUD + soft delete + ownership validation.
- **Deliverable:** A user can register, log in, create a project, and manage it.

## Phase 2 — Screenplay Editor
- Implement `@scriptflow/screenplay-engine` and `@scriptflow/editor-extensions`.
- Integrate Tiptap/ProseMirror with custom screenplay nodes (`sceneHeading`, `action`, `character`, `dialogue`, `parenthetical`, `transition`, `shot`, `note`).
- Implement keyboard-driven auto-formatting and manual toolbar/shortcut overrides.
- Configure `Noto Sans Malayalam` and IME-safe composition handling.
- Build 3-pane editor layout (left scene/character sidebar, center writing area, collapsible right inspector, focus mode).
- **Deliverable:** A user can write a structured Malayalam/English screenplay.

## Phase 3 — Autosave & Management
- Implement IndexedDB local persistence and offline pending-save queue with exponential backoff.
- Implement debounced cloud autosave (`PUT /scripts/:id/content`) with `revision` optimistic concurrency and conflict recovery UI.
- Implement Scene Manager (sync, search, reorder) and Character Manager.
- Implement Version History (periodic & manual snapshots, safe restore).
- **Deliverable:** Reliable writing experience with zero silent data loss.

## Phase 4 — Export
- Implement `@scriptflow/formatting-engine` and HTML screenplay renderer.
- Integrate Playwright + Chromium PDF generation with print CSS and `Noto Sans Malayalam`.
- Integrate Cloudflare R2 upload and signed download URLs.
- Implement Export Settings modal and Export History.
- **Deliverable:** Professionally formatted A4 Malayalam screenplay PDFs.

## Phase 5 — Monetization
- Implement `subscriptions` and `usage_records` modules.
- Build centralized backend Entitlement Service.
- Integrate Razorpay checkout and idempotent webhook verification.
- Enforce Free plan limits (2 active projects, 30-day version history) server-side.
- Build Pricing, Subscription, and Billing UI.
- **Deliverable:** Working freemium SaaS platform.

## Phase 6 — Production Readiness
- Security audit & cross-user authorization tests (Supertest).
- Performance testing on large (100+ page) Malayalam scripts.
- Malayalam IME, glyph, and PDF pagination E2E tests (Playwright).
- Responsive UI polish, logging/monitoring (Sentry), backup strategy, and deployment docs.
- **Deliverable:** Production-ready MVP.
