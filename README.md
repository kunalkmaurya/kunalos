# Learning Tracker

Personal learning workspace built with **Next.js 16 (App Router, Turbopack)**, **PostgreSQL**, **Better Auth**, **Tiptap**, and **Atlassian Design System** patterns.

## Prerequisites

- Node.js 22+ and `pnpm` 10+
- Docker (for local PostgreSQL 16 and Mailpit) or a hosted PostgreSQL 15+ database

## Local Setup

1. **Install dependencies:**

   ```sh
   pnpm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env.local` and set a strong `BETTER_AUTH_SECRET`:

   ```sh
   cp .env.example .env.local
   ```

   Key variables:
   - `DATABASE_URL` — PostgreSQL connection string (default matches `docker-compose.yml` on port `5433`)
   - `BETTER_AUTH_SECRET` — 32+ character random secret (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` / `NEXT_PUBLIC_SITE_URL` — Canonical app URL (`http://localhost:3000` locally)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` — Optional SMTP config (when omitted in dev, verification/reset links are logged to server stdout; `docker-compose.yml` also starts Mailpit on `localhost:1025` / web UI `http://localhost:8025`)
   - `REQUIRE_EMAIL_VERIFICATION` — Set `"true"` in production to enforce email verification before sign-in

3. **Start PostgreSQL & apply migrations:**

   ```sh
   docker compose up -d
   pnpm run db:migrate
   ```

4. **Optional demo seed:**

   ```sh
   pnpm run db:seed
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
- `pnpm run test` — Run unit and PostgreSQL integration tests (Vitest)
- `pnpm run db:migrate` — Apply pending SQL migrations in `db/migrations/`
- `pnpm run db:seed` — Insert sample demo data

## Backup & Restore

- **Logical backup:**

  ```sh
  pg_dump "$DATABASE_URL" --format=custom --file=learning-tracker.dump
  ```

- **Restore into a fresh database:**

  ```sh
  pg_restore --clean --if-exists --no-owner --dbname="$RESTORE_DATABASE_URL" learning-tracker.dump
  ```

- **Confirm restored notes:**

  ```sh
  psql "$RESTORE_DATABASE_URL" -c "SELECT count(*) AS notes_count, max(updated_at) FROM notes;"
  ```

## Deployment Notes

- Run `pnpm run db:migrate` as a release step before starting new application instances.
- Set `NODE_ENV=production`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, and SMTP credentials.
- Healthcheck endpoint: `GET /api/health` verifies PostgreSQL connectivity and returns `200` (`status: "ok"`) or `503` (`status: "degraded"`).
