# Learning Tracker — Implementation Brief for an Agent

**Goal:** Turn this repository into a working, responsive learning tracker with authentication, PostgreSQL persistence, all P0 and P1 API operations, and the matching UI. This is an execution brief, not a status report. None of the product features described here are implemented yet.

## Start here

Read `AGENTS.md`, then `docs/PRD.md`, `docs/SYSTEM_DESIGN.md`, `docs/DATABASE_DESIGN.md`, `docs/db/schema.sql`, and `docs/API_DESIGN.md`. Inspect the current repository and preserve unrelated user changes. Before writing Next.js code, read the relevant guides in `node_modules/next/dist/docs/` for this installed version, especially routing, route handlers, authentication, caching, forms, and deployment. Follow the Atlassian Design System and keep every React component and component file at 150 lines or fewer. Do not commit or push unless explicitly asked.

## Target outcome

A new user can sign up, sign in, create a subject with sections and topics, write notes and add resource links, track statuses and progress, search their content, schedule reviews, manage goals/tasks/tags/bookmarks, export and import their data, and use the app on desktop and mobile. A second user cannot see or change the first user's content. The app works after restart and across devices using PostgreSQL.

## Decisions to make before implementation

Record the choices in `docs/DECISIONS.md` and update the design docs where the contract changes. Choose a maintained authentication solution that supports email/password sign-up, sign-in, sign-out, email verification, password reset, and secure server-side sessions. Prefer provider-managed credentials and reset flows; store only the provider's stable subject in `app_users`. Never build password hashing or reset-token handling casually inside this app. Choose a PostgreSQL access and migration tool, a rich-text editor format, and an email delivery path required by the chosen auth solution. Verify current library compatibility before installation. If external credentials are unavailable, complete the integration with documented environment variables and a local development setup; identify the exact step that needs real credentials.

The product docs assume one note per topic, English full-text search, and server-side persistence. Keep those defaults unless a technical constraint makes them untenable. Define explicit limits for note size, import size, and list sizes, then document them in the API contract and UI.

## Work plan

### 1. Foundation and configuration

- Replace the starter home page with the application shell; keep useful health and error routes.
- Set up local PostgreSQL configuration, versioned migrations, a database connection module, and a safe `.env.example` containing names and placeholders only.
- Apply the P0 schema from `docs/db/schema.sql` through the migration tool. Add separate P1 migrations for goals, priority, review date, tasks, tags, and bookmarks.
- Provide repeatable local setup and seed data that contains no real credentials. Do not modify or commit a real `.env` file.
- Organize server code by domain, with shared validation and authorization helpers. Keep UI components focused and small.

### 2. Authentication and authorization

- Implement sign-up, email verification, sign-in, sign-out, password reset, session expiration, and account recovery screens using the chosen provider's supported flow.
- On first authenticated use, create or find the `app_users` row by `(auth_provider, auth_subject)`; make this operation race safe.
- Protect every app page and every `/api/v1` route. Redirect unauthenticated page requests to sign-in and return `401` from the API.
- Derive the current user on the server for every request. Never accept `ownerId` from the browser. Scope nested reads and writes through `topics → sections → subjects → owner_id` as appropriate.
- Enforce CSRF protection for cookie-authenticated mutations, secure cookie settings, safe redirects, and rate limits on auth, search, and import operations. Return `404` for absent or other-owner resources.
- Add a working sign-out control and a clear session-expired state. Avoid logging passwords, tokens, or note bodies.

### 3. P0 database and domain behavior

- Implement subject, section, topic, note, and resource repositories plus domain operations with validation and ownership checks.
- Support create, rename/edit, reorder, move, archive/restore, and confirmed delete as described in the API design.
- Use transactions for child creation, reorders, moves, and destructive operations. Lock parents for concurrent list changes and return a conflict instead of silently losing an update.
- Calculate progress from completed topic counts; do not store mutable percentages. Exclude archived subjects from dashboard totals.
- Save notes with optimistic `version` checks. Derive `plain_text` from the validated editor document on the server and update it with content in one transaction.
- Implement PostgreSQL full-text search for subject, section, topic, and note matches, always filtered to the current owner.

### 4. P0 HTTP API

Implement every P0 operation in `docs/API_DESIGN.md` under `/api/v1`: dashboard; subject list/detail/outline/create/edit/archive/restore/delete/order; section list/detail/create/edit/delete/order; topic list/detail/create/edit/delete/order/move; note get/save; resource list/create/edit/delete/order; and search. Match the documented JSON envelopes, status codes, validation errors, pagination, and archived-content behavior. Where an endpoint contract is ambiguous, decide once, record it, and update the API design before implementing dependent UI.

Use one application service layer for authorization and business rules so different route handlers cannot diverge. Do not return database rows blindly; return explicit response DTOs. Use parameterized queries and private/no-store responses for personal content.

### 5. P0 UI and dashboard

- Build a responsive app shell with navigation for Dashboard, Subjects, Search, Archive, Reviews, and Settings, plus account controls.
- Dashboard: active subject cards and progress; Learning and Reviewing topic lists; quick actions to create a subject or resume a topic.
- Subject page: ordered sections and topics, progress at both levels, create/edit/reorder/move actions, archive/restore, and delete confirmation with affected counts.
- Topic page: breadcrumbs, title, status, rich-text note editor, resource links, save state, and error recovery. Preserve an unsaved draft on save failure or version conflict.
- Search page: query, result context and excerpts, archived labels, pagination, and a useful empty state.
- Archive page: list archived subjects, inspect them read-only, restore, or delete after confirmation.
- Use Atlassian Design System visual patterns and accessible components. Ensure keyboard operation, visible focus, meaningful labels, status announcements for autosave, and layouts usable on narrow screens.

### 6. P1 features and API

Implement the P1 features in the PRD and their contracts in `docs/API_DESIGN.md`: subject goals/target dates; topic priority/review dates; due and overdue review queue; topic tasks; owner-scoped tags and filters; subject/topic bookmarks; recently edited items; and versioned JSON export/import. Add the P1 tables and columns with migrations, then implement the HTTP routes and UI for each feature.

Import must preview counts and validate format, version, ownership boundaries, size, and references before applying anything. It must use fresh IDs and a transaction; never overwrite existing content without an explicit import mode. Export includes all of the user's content and a schema version, with no auth secrets. If a review is due, it stays in the queue until cleared or rescheduled. Tasks, goals, tags, and bookmarks do not change topic progress.

### 7. Documentation and delivery

- Update the PRD, system design, database design, API design, and SQL schema when implementation resolves an open decision or changes a contract.
- Replace the starter README with setup, environment variable names, migration commands, local run commands, test commands, and deployment notes.
- Document backup and restore steps, including how to confirm a restored database contains notes.
- Report what is implemented, the verification run, and any external credentials or deployment configuration still required. Do not mark a feature complete based only on a mock screen or unconnected endpoint.

## Verification gates

Run lint, typecheck, and production build. Add focused automated tests for authorization boundaries, validation, progress math, note version conflicts, search ownership, transactions for reorder/move, archive behavior, and import/export round trips. Exercise the main browser flow manually or with end-to-end tests on desktop and mobile widths:

1. Sign up and sign in; create Subject → Section → Topic; write and reload a note.
2. Add a resource, change status, and confirm section/subject/dashboard progress.
3. Search title and note text; open the correct result.
4. Reorder and move topics, then reload and confirm persistence.
5. Archive, restore, and delete with confirmation.
6. Schedule a review, add a task/tag/bookmark, export, and import into a clean account.
7. Sign in as a second user and verify both page and API access to the first user's IDs fail.
8. Force a failed note save and a stale note version; confirm the local draft is retained.

## Scope boundary

P0 and P1 are required for this implementation brief. P2 ideas in the PRD—study sessions, flashcards, practice questions, dependencies, templates, attachments, history charts, calendar, and AI assistance—are future work. Their data and API contracts need separate design before implementation. Do not present them as completed in the handoff.

## Completion checklist

- [ ] PostgreSQL migrations apply to an empty database and survive restart.
- [ ] Authentication and account recovery work with real provider configuration.
- [ ] Every P0 and P1 API operation is implemented, owner scoped, and documented.
- [ ] Dashboard and all P0/P1 screens use persisted data.
- [ ] Notes show saving, saved, failed, and conflict states without losing a draft.
- [ ] Search and progress match the documented rules.
- [ ] Import/export round trip works without overwriting existing content silently.
- [ ] Keyboard and mobile flows are usable.
- [ ] Lint, typecheck, build, focused tests, and main user flows pass.
- [ ] README and design docs match the delivered behavior.
