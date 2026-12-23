# ScriptFlow — Database Design

## 1. Overview

ScriptFlow uses **PostgreSQL** (Neon for cloud deployment) with **Drizzle ORM** and **Drizzle Kit** for schema-first migrations. All primary keys use `UUID` (`defaultRandom()`). Timestamps use `timestamptz`.

---

## 2. Entity Relationship Summary

- `users` 1—N `projects`
- `projects` 1—N `scripts`
- `projects` 1—N `characters`
- `projects` 1—N `collaborators`
- `scripts` 1—N `script_versions`
- `scripts` 1—N `scenes`
- `scripts` 1—N `exports`
- `scripts` 1—N `comments`
- `scenes` N—M `characters` via `scene_characters`
- `users` 1—N `subscriptions`
- `users` 1—N `usage_records`

*(Better Auth also manages `sessions`, `accounts`, and `verifications` tables linked to `users.id`.)*

---

## 3. Table Specifications

### `users`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, defaultRandom | |
| `name` | `text` | NOT NULL | |
| `email` | `text` | NOT NULL, UNIQUE | |
| `email_verified` | `boolean` | NOT NULL, default false | Better Auth |
| `avatar_url` | `text` | NULL | |
| `preferred_language` | `text` | NOT NULL, default `'ml'` | Onboarding pref |
| `created_at` | `timestamptz` | NOT NULL, defaultNow | |
| `updated_at` | `timestamptz` | NOT NULL, defaultNow | |

### `projects`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `owner_id` | `uuid` | FK → `users.id` (CASCADE) | Indexed |
| `title` | `text` | NOT NULL | |
| `description` | `text` | NULL | |
| `project_type` | `text` | NOT NULL, default `'feature_film'` | |
| `status` | `text` | NOT NULL, default `'active'` | `active`, `archived` |
| `created_at` | `timestamptz` | NOT NULL | |
| `updated_at` | `timestamptz` | NOT NULL | |
| `deleted_at` | `timestamptz` | NULL | Soft delete |

### `scripts`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `project_id` | `uuid` | FK → `projects.id` (CASCADE) | Indexed |
| `title` | `text` | NOT NULL | |
| `language` | `text` | NOT NULL, default `'ml'` | `ml`, `en`, `ml-en` |
| `format_id` | `text` | NOT NULL, default `'malayalam-film-v1'` | Template ID |
| `content` | `jsonb` | NOT NULL | ProseMirror/Tiptap JSON |
| `revision` | `integer` | NOT NULL, default 1 | Optimistic concurrency |
| `word_count` | `integer` | NOT NULL, default 0 | |
| `created_at` | `timestamptz` | NOT NULL | |
| `updated_at` | `timestamptz` | NOT NULL | |
| `deleted_at` | `timestamptz` | NULL | Soft delete |

### `script_versions`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `script_id` | `uuid` | FK → `scripts.id` (CASCADE) | Indexed |
| `version_number` | `integer` | NOT NULL | Unique per `script_id` |
| `content_snapshot` | `jsonb` | NOT NULL | Immutable snapshot |
| `description` | `text` | NULL | |
| `created_by` | `uuid` | FK → `users.id` | |
| `created_at` | `timestamptz` | NOT NULL | |

### `scenes`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `script_id` | `uuid` | FK → `scripts.id` (CASCADE) | Indexed |
| `node_id` | `text` | NOT NULL | Matches ProseMirror node ID |
| `scene_number` | `integer` | NOT NULL | |
| `heading` | `text` | NOT NULL | |
| `location` | `text` | NULL | |
| `interior_exterior` | `text` | NULL | `INT`, `EXT`, `പുറം`, `അകം`, etc. |
| `time_of_day` | `text` | NULL | |
| `summary` | `text` | NULL | |
| `sort_order` | `integer` | NOT NULL | Indexed with `script_id` |

### `characters`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `project_id` | `uuid` | FK → `projects.id` (CASCADE) | Indexed |
| `name` | `text` | NOT NULL | |
| `aliases` | `jsonb` | NOT NULL, default `'[]'` | String array |
| `age` | `text` | NULL | |
| `description` | `text` | NULL | |
| `character_arc` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL | |
| `updated_at` | `timestamptz` | NOT NULL | |

### `scene_characters`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `scene_id` | `uuid` | FK → `scenes.id` (CASCADE) | Unique `(scene_id, character_id)` |
| `character_id` | `uuid` | FK → `characters.id` (CASCADE) | |

### `collaborators`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `project_id` | `uuid` | FK → `projects.id` (CASCADE) | Unique `(project_id, user_id)` |
| `user_id` | `uuid` | FK → `users.id` (CASCADE) | |
| `role` | `text` | NOT NULL | `owner`, `editor`, `viewer` |
| `invited_at` | `timestamptz` | NOT NULL | |
| `accepted_at` | `timestamptz` | NULL | |

### `exports`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `script_id` | `uuid` | FK → `scripts.id` (CASCADE) | Indexed |
| `user_id` | `uuid` | FK → `users.id` | |
| `file_type` | `text` | NOT NULL | `pdf`, `docx` |
| `storage_path` | `text` | NULL | R2 object key |
| `status` | `text` | NOT NULL | `pending`, `processing`, `completed`, `failed` |
| `revision` | `integer` | NOT NULL | Script revision exported |
| `created_at` | `timestamptz` | NOT NULL | |

### `subscriptions`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `user_id` | `uuid` | FK → `users.id` (CASCADE) | Indexed |
| `plan` | `text` | NOT NULL | `free`, `pro` |
| `status` | `text` | NOT NULL | `active`, `past_due`, `cancelled`, `expired` |
| `provider` | `text` | NOT NULL, default `'razorpay'` | |
| `provider_subscription_id` | `text` | NULL, UNIQUE | |
| `current_period_start` | `timestamptz` | NULL | |
| `current_period_end` | `timestamptz` | NULL | |

### `usage_records`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `user_id` | `uuid` | FK → `users.id` (CASCADE) | Indexed |
| `metric` | `text` | NOT NULL | e.g., `pdf_exports`, `active_projects` |
| `quantity` | `integer` | NOT NULL, default 0 | |
| `period_start` | `timestamptz` | NOT NULL | |
| `period_end` | `timestamptz` | NOT NULL | |

### `comments`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `script_id` | `uuid` | FK → `scripts.id` (CASCADE) | Indexed |
| `user_id` | `uuid` | FK → `users.id` (CASCADE) | |
| `content` | `text` | NOT NULL | |
| `created_at` | `timestamptz` | NOT NULL | |
| `updated_at` | `timestamptz` | NOT NULL | |

---

## 4. Database Rules
- All multi-table mutations (e.g., creating a project + initial script, restoring a version) run inside `db.transaction(...)`.
- Soft-deleted rows (`deleted_at IS NOT NULL`) are excluded from normal queries and entitlement counts.
- Generated PDFs/DOCXs are **never** stored as `bytea` in PostgreSQL; only R2 `storage_path` keys are stored.
