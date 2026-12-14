<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project Rules

### Product and Technical Documentation

- Read [docs/PRD.md](docs/PRD.md) for product scope and feature priorities before planning product changes.
- Read [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md) for architecture, data flows, and implementation boundaries.
- Read [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) and [docs/db/schema.sql](docs/db/schema.sql) before changing persistence or data models.
- Read [docs/API_DESIGN.md](docs/API_DESIGN.md) before adding or changing API endpoints.
- Use [docs/IMPLEMENTATION_BRIEF.md](docs/IMPLEMENTATION_BRIEF.md) as the execution checklist when building the learning tracker.
- Keep these documents aligned when implementation decisions change. They are proposed designs, so resolve their open decisions before treating them as final contracts.

### Design System

- Follow **Atlassian Design System** (`https://atlassian.design/`) as the design system and visual/UI reference for this app.
- For UI work in this repository, read [skills/kunal-os-ui/SKILL.md](skills/kunal-os-ui/SKILL.md) to match the existing Kunal OS dashboards and theme.

### Component Size

- Keep every React component (and component file) at **150 lines or fewer**.
- Split larger UI sections, helpers, types, and mock/data definitions into smaller, focused files rather than growing a single component file.

### Git & Commit Safety

- **Do not commit anything** (`git commit`, `git push`) unless the user explicitly asks you to commit.
- When the user explicitly asks to commit changes, **always perform a pre-commit check first**:
  1. Inspect `git status` and `git diff` to verify only intended files are staged.
  2. Check `.env`, `.env.example`, and all staged files to ensure no real credentials, passwords, secrets, tokens, or risky/sensitive values are being committed.
  3. Never stage or commit `.env` or any file containing real secrets; abort and warn the user if anything risky is found.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
