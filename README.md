# Kunal OS

Personal learning and productivity workspace built with **Next.js 16 (App Router, Turbopack)**, **PostgreSQL**, **Better Auth**, **Tiptap**, **Lucide Icons**, and **Atlassian Design System** patterns with full **Light & Dark mode** support.

## Features

### Workspaces & Navigation
- **Top Workspace Switcher**: Dedicated dashboards for **Learning** (`/`), **Content** (`/content`), **Finance** (`/finance`), **Health** (`/health`), and **Goals** (`/goals`).
- **Dual Collapsible Sidebars**:
  - **Left Subject Outline Sidebar**: Appears on subject and topic pages with curved tree-connector lines, collapsible sections, progress counts, and live auto-sync on edits.
  - **Right Navigation Sidebar**: Quick access to **Dashboard**, **Subjects**, **Search**, **Reviews**, **Archive**, **Profile**, and **Settings & Data** (hidden by default).
- **Light & Dark Mode**: System-aware `color-scheme` with FOUC prevention and a persistent header toggle.
- **Profile & Account** (`/profile`): Update display name, change password, view verification status, and access account menu from the top bar.

### Learning Tracker (P0 & P1)
- **Hierarchy**: **Subject → Section → Topic → Note / Resources / Tasks / Tags / Interview Questions**.
- **Progress Tracking**: Computed from `completed / total` topics (`0%` for empty containers; archived subjects excluded from dashboard totals).
- **Ordering & Moves**: Reorder subjects, sections, topics, and resources, or move topics across sections atomically inside PostgreSQL transactions.
- **Note Editor & Markdown Reader**:
  - 4 modes: **Edit** (Tiptap rich-text with Markdown shortcuts), **Markdown** (raw source), **Split Preview** (side-by-side Markdown + live Reader), and **Reader** (distraction-free read-only view).
  - Local-first editing with explicit **Save** button, status indicator (`Saved`, `Editing`, `Saving...`, `Save failed`, `Conflict`), `beforeunload` unsaved-draft protection, and optimistic `version` conflict recovery.
- **Interview Questions**: Per-topic Q&A bank with difficulty (`easy`, `medium`, `hard`), show/hide reference answer, mastery tracking, and PostgreSQL persistence.
- **Search, Reviews, Archive & Data Transfer**:
  - Full-text search (`tsvector` + GIN indexes) across subjects, sections, topics, and notes.
  - Due & overdue Review Queue (`/reviews`) with reschedule and mark-reviewed actions.
  - Subject archiving (read-only) and restore (`/archive`), plus confirmed cascading deletes with impact counts.
  - Versioned JSON export (`GET /api/v1/export`) and validated import preview/apply (`merge` or `replace` mode) in `/settings/data`.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Cmd + B` (macOS) / `Ctrl + B` | Toggle right navigation sidebar |
| `Option + B` (macOS) / `Alt + B` | Toggle left subject outline sidebar (on subject/topic pages) |
| `T` | Toggle Light / Dark theme (when not typing in an input or editor) |

## Prerequisites

- Node.js 22+ and `pnpm` 10+
- Docker (for local PostgreSQL 16 and Mailpit) or a hosted PostgreSQL 15+ database (e.g., Neon)

## Local Setup

1. **Install dependencies:**

   ```sh
   pnpm install
   ```

2. **Configure environment variables:**

   ```sh
   cp .env.example .env.local
   ```

   Key variables in `.env.local`:
   - `DATABASE_URL` — PostgreSQL connection string (local Docker default uses port `5433`, or set your Neon/hosted URL)
   - `BETTER_AUTH_SECRET` — 32+ character random secret (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` / `NEXT_PUBLIC_SITE_URL` — Canonical app URL (`http://localhost:3000` locally)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` — Optional SMTP config (local `docker-compose.yml` includes Mailpit on `localhost:1025` / UI `http://localhost:8025`; when omitted, verification links log to server stdout)
   - `REQUIRE_EMAIL_VERIFICATION` — Set `"true"` in production to require email verification before sign-in

3. **Start PostgreSQL (if local) & apply migrations:**

   ```sh
   docker compose up -d
   pnpm exec tsx --env-file=.env.local scripts/migrate.ts
   ```

4. **Optional local demo seed:**

   ```sh
   pnpm exec tsx --env-file=.env.local scripts/seed.ts
   ```

5. **Run the app:**

   ```sh
   pnpm run dev
   ```

## Scripts

- `pnpm run dev` — Start development server
- `pnpm run build` — Build production bundle
- `pnpm run start` — Serve production build
- `pnpm run lint` — Run ESLint
- `pnpm run typecheck` — Run `tsc --noEmit`
- `pnpm run test` — Run Vitest unit and PostgreSQL integration tests
- `pnpm run db:migrate` — Apply pending SQL migrations in `db/migrations/`
- `pnpm run db:seed` — Insert sample demo user and subject

## Backup & Restore

- **Logical backup:**

  ```sh
  pg_dump "$DATABASE_URL" --format=custom --file=kunal-os.dump
  ```

- **Restore into a fresh database:**

  ```sh
  pg_restore --clean --if-exists --no-owner --dbname="$RESTORE_DATABASE_URL" kunal-os.dump
  ```

- **Confirm restored notes:**

  ```sh
  psql "$RESTORE_DATABASE_URL" -c "SELECT count(*) AS notes_count, max(updated_at) FROM notes;"
  ```

## Deployment Notes

- Apply migrations (`pnpm run db:migrate`) as a release step before starting new instances.
- Set `NODE_ENV=production`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `SMTP_*` / `EMAIL_FROM`, and `REQUIRE_EMAIL_VERIFICATION=true`.
- **Healthcheck endpoint**: `GET /api/health` verifies PostgreSQL connectivity and returns `200` (`status: "ok"`) or `503` (`status: "degraded"`).

## API Reference

All `/api/v1/*` endpoints require an authenticated session cookie (returning `401 UNAUTHENTICATED` otherwise), enforce owner scoping on every query, use `Cache-Control: private, no-store`, and return `{ data, page? }` or `{ error: { code, message, fields?, details?, requestId } }`.

### Auth & Health

| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Database connectivity probe (`200 ok` / `503 degraded`) |
| `GET, POST /api/auth/[...all]` | Better Auth sign-up, sign-in, sign-out, verification, and password reset |

### Dashboard & Subjects

| Method & Path | Purpose |
| --- | --- |
| `GET /api/v1/dashboard` | Overall progress, active subjects, Learning/Reviewing/Recent topics, due review count, and bookmarks |
| `GET, POST /api/v1/subjects` | List subjects (`archived=false\|true`, `limit`, `cursor`) or create a subject |
| `PUT /api/v1/subjects/order` | Atomically reorder active subjects (`{ ids }`, `409 LIST_CHANGED` on stale list) |
| `GET, PATCH, DELETE /api/v1/subjects/[subjectId]` | Read, update (`title`, `description`, `goal`, `targetDate`), or delete subject |
| `GET /api/v1/subjects/[subjectId]/impact` | Preview section, topic, note, and resource counts before deletion |
| `GET /api/v1/subjects/[subjectId]/outline` | Full subject hierarchy (sections, topics, tags, bookmarks) |
| `POST /api/v1/subjects/[subjectId]/archive` | Archive subject (makes descendants read-only) |
| `POST /api/v1/subjects/[subjectId]/restore` | Restore archived subject |

### Sections & Topics

| Method & Path | Purpose |
| --- | --- |
| `GET, POST /api/v1/subjects/[subjectId]/sections` | List ordered sections with progress or create a section |
| `PUT /api/v1/subjects/[subjectId]/sections/order` | Atomically reorder sections (`{ ids }`) |
| `GET, PATCH, DELETE /api/v1/sections/[sectionId]` | Read, rename, or delete a section |
| `GET, POST /api/v1/sections/[sectionId]/topics` | List paginated topics or create a topic |
| `PUT /api/v1/sections/[sectionId]/topics/order` | Atomically reorder topics (`{ ids }`) |
| `GET, PATCH, DELETE /api/v1/topics/[topicId]` | Topic detail (breadcrumbs, note, resources, tasks, tags), update (`title`, `status`, `priority`, `reviewAt`), or delete |
| `POST /api/v1/topics/[topicId]/move` | Move topic to another section (`{ targetSectionId, targetIndex }`) in one transaction |

### Notes, Resources & Interview Questions

| Method & Path | Purpose |
| --- | --- |
| `GET, PUT /api/v1/topics/[topicId]/note` | Get or save note (`{ expectedVersion, content }`, max 256 KB, `409 VERSION_CONFLICT` on stale version) |
| `GET, POST /api/v1/topics/[topicId]/resources` | List or add `http:`/`https:` resource links |
| `PUT /api/v1/topics/[topicId]/resources/order` | Atomically reorder topic resources |
| `PATCH, DELETE /api/v1/resources/[resourceId]` | Edit or remove a resource link |
| `GET, POST /api/v1/topics/[topicId]/questions` | List or add topic interview questions (`question`, `answer`, `difficulty`) |
| `PATCH, DELETE /api/v1/questions/[questionId]` | Update, mark mastered, or delete an interview question |

### Search, Reviews, Tasks, Tags, Bookmarks & Data Transfer

| Method & Path | Purpose |
| --- | --- |
| `GET /api/v1/search?q=...&archived=all\|true\|false` | Ranked PostgreSQL full-text search across subjects, sections, topics, and notes |
| `GET /api/v1/reviews?dueBefore=...` | Paginated due and overdue topics |
| `GET, POST /api/v1/topics/[topicId]/tasks` | List or create topic checklist items |
| `PATCH, DELETE /api/v1/tasks/[taskId]` | Toggle or delete a checklist item |
| `GET, POST /api/v1/tags` | List or create owner-scoped tags |
| `PATCH, DELETE /api/v1/tags/[tagId]` | Rename or delete a tag |
| `PUT /api/v1/topics/[topicId]/tags` | Replace topic tag assignments (`{ tagIds }`) |
| `GET /api/v1/bookmarks` | List bookmarked subjects and topics |
| `PUT, DELETE /api/v1/bookmarks/subjects/[subjectId]` | Bookmark or unbookmark a subject |
| `PUT, DELETE /api/v1/bookmarks/topics/[topicId]` | Bookmark or unbookmark a topic |
| `GET /api/v1/export` | Download versioned JSON backup (`schemaVersion: 1`, no auth secrets) |
| `POST /api/v1/import/preview` | Validate and count a JSON backup (max 5 MB) before applying |
| `POST /api/v1/import` | Transactional import (`mode: "merge" \| "replace"`) with fresh UUIDs |
