# ScriptFlow

A specialized, Malayalam-first screenwriting SaaS platform built with Next.js, NestJS, PostgreSQL (Drizzle ORM), Better Auth, Tiptap/ProseMirror, Playwright PDF export, Cloudflare R2, and Razorpay.

## Monorepo Structure

- `apps/web` — Next.js 15 App Router frontend (Landing, Auth, Onboarding, Dashboard, 3-Pane Screenplay Editor)
- `apps/api` — NestJS REST API (`/api/v1`, Swagger at `/api/docs`)
- `packages/screenplay-engine` — Framework-agnostic screenplay parser, validator, `Intl.Segmenter` Malayalam Unicode helpers, scene/character extractors, and statistics
- `packages/editor-extensions` — Tiptap/ProseMirror screenplay nodes and IME-safe keyboard shortcuts
- `packages/formatting-engine` — Configurable screenplay templates (`malayalam-film-v1`) and A4 HTML/CSS print renderer
- `packages/database` — Drizzle ORM PostgreSQL schema and Drizzle Kit migrations
- `packages/shared-types` — Shared TypeScript DTOs
- `packages/validation` — Shared Zod schemas

## Local Setup

1. Install dependencies:
   ```powershell
   pnpm.cmd install
   ```
2. Configure environment variables:
   ```powershell
   Copy-Item .env.example apps\api\.env
   Copy-Item .env.example packages\database\.env
   ```
   Set `DATABASE_URL` (Neon or local PostgreSQL) and a 32+ character `BETTER_AUTH_SECRET`.
3. Apply database migrations:
   ```powershell
   pnpm.cmd db:migrate
   ```
4. Start development servers:
   ```powershell
   pnpm.cmd dev
   ```

## Optional Production Integrations
- **PDF Export Storage (Cloudflare R2):** Configure `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `R2_ENDPOINT` in `apps/api/.env`. Install Chromium for Playwright via `pnpm.cmd --filter @scriptflow/api exec playwright install chromium`.
- **Billing (Razorpay):** Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_PRO_MONTHLY_PLAN_ID`, and `RAZORPAY_PRO_YEARLY_PLAN_ID`.
- **Database Backups:** Use Neon automated point-in-time recovery (PITR) or scheduled `pg_dump` backups for production PostgreSQL.

## Verification Commands
```powershell
pnpm.cmd -r --workspace-concurrency=1 build
pnpm.cmd -r typecheck
pnpm.cmd -r test
```
