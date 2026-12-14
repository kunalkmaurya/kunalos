# Architectural & Implementation Decisions

This document records the resolved open decisions from `docs/PRD.md`, `docs/SYSTEM_DESIGN.md`, `docs/DATABASE_DESIGN.md`, `docs/API_DESIGN.md`, and `docs/IMPLEMENTATION_BRIEF.md`.

## Client state management

- Redux Toolkit and React Redux manage shared client UI state inside the authenticated app. The store is created per mounted provider instance and is not a module singleton, so server requests do not share state.
- Sidebar visibility is the first Redux slice. Server-fetched learning data remains owned by the existing pages, API, and PostgreSQL; short-lived form drafts and note autosave state remain local to their components.

## 1. Authentication & Session Management

- **Provider:** `better-auth` backed by the application's PostgreSQL `pg.Pool`.
- **Flows:** Email/password sign-up, sign-in, sign-out, email verification, and password reset.
- **User Mapping:** On first authenticated request, `ensureAppUser("better-auth", session.user.id)` performs a race-safe `INSERT ... ON CONFLICT (auth_provider, auth_subject) DO NOTHING` followed by `SELECT` to resolve the internal `app_users.id` UUID.
- **Session & Security:** `HttpOnly`, `SameSite=Lax`, `Secure` (in production) session cookies; CSRF protection via origin/host verification on cookie-authenticated mutations; built-in rate limiting on auth routes plus application-level rate limiting on auth, search, and import endpoints.

## 2. Email Delivery

- **Local Development:** When `SMTP_HOST` is not set, verification and password-reset URLs are emitted as structured server log entries (without logging passwords or session tokens), or routed to local Mailpit (`localhost:1025`) when configured via `docker-compose.yml`.
- **Production:** Standard SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).

## 3. PostgreSQL Access & Versioned Migrations

- **Driver:** `pg` (`node-postgres` `Pool`) with parameterized SQL queries and explicit transaction helpers (`withTransaction`).
- **Migrations:** Versioned SQL files in `db/migrations/` tracked in a `schema_migrations` table and executed explicitly via `pnpm run db:migrate` (never on every app start).
  - `0001_p0_schema.sql`: P0 tables (`app_users`, `subjects`, `sections`, `topics`, `notes`, `resources`), generated `tsvector` columns, GIN indexes, and `updated_at` triggers.
  - `0002_p1_schema.sql`: P1 extensions (`subjects.goal`, `subjects.target_date`, `topics.priority`, `topics.review_at`, `topic_tasks`, `tags`, `topic_tags`, `subject_bookmarks`, `topic_bookmarks`).
  - `0003_auth_schema.sql`: `better-auth` tables (`user`, `session`, `account`, `verification`).

## 4. Rich-Text Editor Format & Validation

- **Editor:** Tiptap (ProseMirror JSON document `{ "type": "doc", "content": [...] }`).
- **Server Validation & Sanitization:** The server validates the JSON AST against a strict allowlist of nodes (`doc`, `paragraph`, `heading`, `bulletList`, `orderedList`, `listItem`, `blockquote`, `codeBlock`, `hardBreak`, `horizontalRule`, `text`) and marks (`bold`, `italic`, `code`, `strike`, `link` restricted to `http:` / `https:` URLs). `plain_text` is extracted server-side in the same transaction as `content`.

## 5. Explicit Operational Limits

- **Note Size:** Maximum `262,144` bytes (256 KB) serialized JSON per note (`413 PAYLOAD_TOO_LARGE` when exceeded).
- **Import Size:** Maximum `5,242,880` bytes (5 MB) JSON payload; maximum `100` subjects, `1,000` sections, and `5,000` topics per import.
- **Import Modes:**
  - `merge`: Imports subjects/sections/topics/notes/resources/tasks/tags/bookmarks with fresh UUIDs alongside existing data (tags matched by normalized name).
  - `replace`: Deletes existing owned subjects/tags in the same transaction only after validation succeeds and the user explicitly selects `replace` mode.
- **List Pagination:** Default `limit = 20`, maximum `limit = 100`.
- **Rate Limits:**
  - Auth mutations: 20 requests / minute / IP
  - Search: 60 requests / minute / user
  - Import preview & apply: 10 requests / minute / user

## 6. Design System & Component Architecture

- **Design System:** Atlassian Design System (ADS) visual hierarchy, `3px`/`6px` rounded geometry, lozenge status badges, card elevation, accessible focus rings, and `aria-live` autosave status, using the project's existing color palette (`#f4f4f4` canvas, `#ffffff` surface, `#161616` header/primary text, `#0f62fe` primary accent).
- **Component Size:** Every React component and component file is kept at **150 lines or fewer**.
