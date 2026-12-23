# ScriptFlow — Implementation Status

**Current Phase:** Phase 1 — Foundation (Completed) — Ready for Phase 2 (Screenplay Editor)  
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

### Phase 1 — Foundation
- **Monorepo & Tooling:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, `.gitignore`, `.env.example`.
- **Shared Packages:**
  - `@scriptflow/shared-types` — User, Project, Script, and API error types.
  - `@scriptflow/validation` — Zod schemas for auth, profile/onboarding, and project CRUD.
  - `@scriptflow/database` — Drizzle ORM PostgreSQL schema (15 tables including Better Auth tables) and initial SQL migration (`packages/database/drizzle/0000_lucky_prima.sql`).
- **Backend API (`apps/api`):**
  - NestJS modular monolith with `/api/v1`, Swagger (`/api/docs`), startup env validation, `ZodValidationPipe`, and `GlobalExceptionFilter`.
  - Better Auth integration (`/api/v1/auth/*`), `AuthGuard`, and `@CurrentUser()` decorator.
  - `UsersModule` (`GET/PATCH /api/v1/users/me`) and `ProjectsModule` (CRUD, soft delete, restore, ownership checks, Free plan 2-project limit).
  - Supertest security & validation tests (`apps/api/test/projects.e2e.spec.ts`) — 4/4 passing.
- **Frontend Web (`apps/web`):**
  - Next.js 15 App Router, Tailwind CSS, `Noto Sans Malayalam` + `Inter` + `Newsreader` typography, TanStack Query, React Hook Form + Zod, Better Auth client.
  - Editorial Landing Page (`/`), Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`), Onboarding (`/onboarding`).
  - Dashboard (`/dashboard`, `/dashboard/projects`, `/dashboard/recent`, `/dashboard/templates`, `/dashboard/trash`, `/dashboard/settings`) + Create Screenplay Modal.

---

## In Progress
- Ready to begin **Phase 2 — Screenplay Editor** (`@scriptflow/screenplay-engine`, `@scriptflow/editor-extensions`, Tiptap integration, Malayalam IME-safe editing).

## Pending
- Phase 2: Screenplay Engine & Tiptap Editor.
- Phase 3: IndexedDB Autosave, Concurrency, Scenes, Characters, Version History.
- Phase 4: Formatting Engine, Playwright PDF Export, Cloudflare R2.
- Phase 5: Razorpay Subscriptions & Entitlements.
- Phase 6: Security Audit, Performance, E2E Tests, Production Deployment.

## Known Bugs / Blockers
- Docker is not installed locally; a PostgreSQL `DATABASE_URL` (e.g., Neon or local PostgreSQL) must be configured in `.env` before running `pnpm.cmd db:migrate` and starting `apps/api`.
- On Windows PowerShell, invoke pnpm via `pnpm.cmd` due to script execution policy on `pnpm.ps1`.
- Email delivery (verification / password reset) and Google OAuth require SMTP/email provider and `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` configuration in `.env`.

## Commands to Run
- `pnpm.cmd install`
- `pnpm.cmd build`
- `pnpm.cmd typecheck`
- `pnpm.cmd test`
- `pnpm.cmd db:generate` / `pnpm.cmd db:migrate`
- `pnpm.cmd dev`
