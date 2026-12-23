# ScriptFlow — API Specification

**Base URL:** `/api/v1`  
**Authentication:** Better Auth HTTP-only session cookies (all endpoints below except `/auth/*` and webhooks require a valid authenticated session).  
**Documentation:** Swagger / OpenAPI available at `/api/docs` in development.

---

## 1. Standard Error Format

```json
{
  "statusCode": 409,
  "code": "REVISION_CONFLICT",
  "message": "The screenplay has been updated elsewhere.",
  "details": {
    "currentRevision": 13
  }
}
```

---

## 2. Endpoints

### Authentication (Better Auth)
- `POST /api/v1/auth/register` — Register with name, email, password
- `POST /api/v1/auth/login` — Email/password login
- `POST /api/v1/auth/logout` — Invalidate session
- `POST /api/v1/auth/forgot-password` — Request password reset email
- `POST /api/v1/auth/reset-password` — Reset password with token
- `GET  /api/v1/auth/session` — Get current session & user

### Users
- `GET   /api/v1/users/me` — Get current user profile, preferences & active plan
- `PATCH /api/v1/users/me` — Update name, avatar, preferred language, onboarding status

### Projects
- `GET    /api/v1/projects` — List active projects (supports `?includeDeleted=true` for Trash)
- `POST   /api/v1/projects` — Create project (enforces Free plan limit: max 2 active projects)
- `GET    /api/v1/projects/:id` — Get project details & scripts (ownership verified)
- `PATCH  /api/v1/projects/:id` — Update title, description, status
- `DELETE /api/v1/projects/:id` — Soft delete project (`deleted_at = NOW()`)

### Scripts
- `GET    /api/v1/scripts/:id` — Fetch script metadata, `content`, and `revision`
- `POST   /api/v1/scripts` — Create a new script inside an owned project
- `PATCH  /api/v1/scripts/:id` — Update script title, language, or `formatId`
- `DELETE /api/v1/scripts/:id` — Soft delete script
- `PUT    /api/v1/scripts/:id/content` — Autosave content with `expectedRevision`
  - **Request:** `{ "expectedRevision": 12, "content": { "type": "doc", "content": [...] } }`
  - **Response (200):** `{ "revision": 13, "wordCount": 1420, "updatedAt": "..." }`
  - **Response (409):** `{ "code": "REVISION_CONFLICT", "message": "The screenplay has been updated elsewhere." }`
- `GET    /api/v1/scripts/:id/statistics` — Scene count, character count, dialogue/action ratio, estimated runtime
- `POST   /api/v1/scripts/:id/duplicate` — Duplicate script
- `POST   /api/v1/scripts/:id/restore` — Restore soft-deleted script

### Scenes
- `GET    /api/v1/scripts/:id/scenes` — List ordered scenes
- `POST   /api/v1/scripts/:id/scenes` — Create scene metadata entry
- `PATCH  /api/v1/scenes/:id` — Update scene summary/metadata
- `DELETE /api/v1/scenes/:id` — Remove scene metadata
- `PATCH  /api/v1/scripts/:id/scenes/reorder` — Persist reordered scene IDs

### Characters
- `GET    /api/v1/projects/:id/characters` — List project characters
- `POST   /api/v1/projects/:id/characters` — Create character
- `PATCH  /api/v1/characters/:id` — Update character name, aliases, age, description, arc
- `DELETE /api/v1/characters/:id` — Delete character

### Versions
- `GET  /api/v1/scripts/:id/versions` — List version snapshots (respects plan retention)
- `POST /api/v1/scripts/:id/versions` — Create manual/periodic immutable snapshot
- `GET  /api/v1/versions/:id` — Get specific snapshot content
- `POST /api/v1/versions/:id/restore` — Save current state as new snapshot, then restore selected version

### Exports
- `POST /api/v1/scripts/:id/export/pdf` — Render & generate PDF, upload to R2
- `GET  /api/v1/exports/:id` — Check export job status
- `GET  /api/v1/exports/:id/download` — Return short-lived signed R2 download URL

### Subscriptions & Billing
- `GET  /api/v1/subscriptions/current` — Current plan & entitlements
- `POST /api/v1/subscriptions/checkout` — Create Razorpay subscription/checkout session
- `POST /api/v1/subscriptions/cancel` — Cancel active subscription
- `POST /api/v1/webhooks/razorpay` — Idempotent Razorpay webhook handler (HMAC verified)
