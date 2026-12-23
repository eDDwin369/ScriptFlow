# ScriptFlow — Implementation Status

**Current Phase:** All MVP Phases (1–6) Completed  
**Last Updated:** 2026-12-23

---

## Completed

### Planning & Architecture Documentation
- `docs/PRODUCT_REQUIREMENTS.md`
- `docs/SYSTEM_ARCHITECTURE.md`
- `docs/DATABASE_DESIGN.md`
- `docs/API_SPECIFICATION.md`
- `docs/SCREENPLAY_ENGINE.md`
- `docs/DEVELOPMENT_ROADMAP.md`
- `README.md`

### Phase 1 — Foundation
- Monorepo (`pnpm` workspaces + Turborepo), `@scriptflow/shared-types`, `@scriptflow/validation`, `@scriptflow/database` (15 PostgreSQL tables + `0000_lucky_prima.sql` applied to Neon).
- NestJS API with Better Auth (`/api/v1/auth/*`), `UsersModule`, `ProjectsModule` (CRUD, soft delete/restore, ownership, Free plan 2-project limit).
- Next.js 15 App Router Landing Page, Auth pages, Onboarding, and Dashboard.

### Phase 2 — Screenplay Editor
- `@scriptflow/screenplay-engine` (`Intl.Segmenter` Malayalam grapheme helpers, parser, validator, scene/character extraction, statistics) — 5/5 unit tests passing.
- `@scriptflow/editor-extensions` (Tiptap custom screenplay nodes + IME-safe `ScreenplayKeymap`).
- `ScriptsModule` API (`GET/POST/PATCH/DELETE /scripts`, `PUT /scripts/:id/content` with `409 REVISION_CONFLICT`, `GET /scripts/:id/statistics`).
- 3-Pane Screenplay Editor UI (`/projects/[id]/scripts/[scriptId]`).

### Phase 3 — Autosave & Management
- IndexedDB local draft persistence (`apps/web/src/lib/autosave-db.ts`), offline queue with exponential backoff, refresh recovery banner, `409 REVISION_CONFLICT` recovery UI, and periodic 10-minute version snapshots.
- `ScenesModule` (`GET/POST/PATCH/DELETE`, `PATCH /scripts/:id/scenes/reorder`).
- `CharactersModule` (`GET/POST/PATCH/DELETE`) + Character Manager modal.
- `VersionsModule` (`GET/POST`, `POST /versions/:id/restore` with automatic pre-restore snapshot, Free plan 30-day retention) + Version History modal.

### Phase 4 — Formatting Engine & PDF Export
- `@scriptflow/formatting-engine` (`MALAYALAM_FILM_TEMPLATE`, `STANDARD_FEATURE_TEMPLATE`, `renderScreenplayHtml` with A4 print CSS, `Noto Sans Malayalam` / `Manjari` / `Noto Serif Malayalam`, HTML escaping, title page, page/scene numbers) — 2/2 unit tests passing.
- `StorageModule` (`R2StorageService` using S3/Cloudflare R2 signed URLs) & `ExportsModule` (`PdfRendererService` using Playwright Chromium, `POST /scripts/:id/export/pdf`, `GET /scripts/:id/exports`, `GET /exports/:id`, `GET /exports/:id/download`).
- Export Modal & Export History UI in `apps/web`.

### Phase 5 — Monetization
- `EntitlementService` (centralized Free vs Pro limits).
- `SubscriptionsModule` (`GET /subscriptions/current`, `POST /subscriptions/checkout`, `POST /subscriptions/cancel`, idempotent `POST /webhooks/razorpay` with HMAC SHA-256 verification).
- Subscription & Pricing UI (`/dashboard/subscription`).

### Phase 6 — Production Readiness
- Security, ownership isolation, concurrency, and Razorpay webhook tests (`apps/api/test/projects.e2e.spec.ts`, `scripts.e2e.spec.ts`, `security-and-billing.e2e.spec.ts`) — 11/11 passing.
- Full workspace build (`8/8`), typecheck (`8/8`), and test suites (`18/18` total) verified.

---

## Configuration Required for Optional Third-Party Services
- **Cloudflare R2 (PDF Export Storage):** Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `R2_ENDPOINT` in `apps/api/.env`, and run `pnpm.cmd --filter @scriptflow/api exec playwright install chromium`.
- **Razorpay Billing:** Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_PRO_MONTHLY_PLAN_ID`, and `RAZORPAY_PRO_YEARLY_PLAN_ID` in `apps/api/.env`.
- **Google OAuth:** Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `apps/api/.env`.

## Commands to Run
- `pnpm.cmd dev` — Start Web (`3000`) and API (`4000`)
- `pnpm.cmd -r --workspace-concurrency=1 build` — Build all packages & apps
- `pnpm.cmd -r typecheck` — Typecheck all packages & apps
- `pnpm.cmd -r test` — Run all Vitest & Supertest suites
