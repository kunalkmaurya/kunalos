---
name: kunal-os-ui
description: Design or update Kunal OS pages and components so they match the existing workspace dashboards, shell, and theme. Use for UI work in this repository; do not apply to unrelated products.
---

# Kunal OS UI

Use the current application as the source of truth. Before changing a page, inspect `src/app/globals.css`, `src/components/shell/AppShell.tsx`, and a comparable dashboard such as `src/components/dashboard/DashboardClient.tsx`, `src/components/content/ContentDashboardClient.tsx`, or `src/components/goals/GoalsDashboard.tsx`. `docs/screenshots/dashboard.png` is a visual reference for the dashboard layout. Follow `AGENTS.md` if its design-system direction changes. Read the relevant installed Next.js guide before writing code.

## Visual language

- Use the IBM Plex Sans text face already configured in `src/app/layout.tsx`; reserve IBM Plex Mono for code and technical data.
- Use the existing color tokens in `src/app/globals.css`. The current light palette is surface `#f4f4f4`, raised surface `#ffffff`, text `#161616`, secondary text `#525252`, border `#e0e0e0`, input border `#c6c6c6`, action blue `#0f62fe`, hover blue `#0353e9`, and error red `#da1e28`. Prefer token-backed utilities so dark mode continues to work.
- Keep the app shell: dark top bar, light workspace surface, white content panels, subtle borders, small radii, and restrained shadows. Do not introduce a separate page palette, large gradients, glass effects, or oversized rounded cards.
- Match the established scale: page titles around 24 px, section titles around 16 px, body text around 14 px, helper text around 12 px, and metric values around 24 px. Keep labels concise and readable.

## Dashboard composition

- Start with the same full-width content rhythm: a bordered white header with the page title, one-sentence purpose, and primary action; then metrics if they convey real state; then the page's main content.
- Use `space-y-6` between major dashboard sections, `gap-4` in grids, and `p-4` to `p-6` inside panels. Metric cards use a four-column desktop grid and collapse to two and then one column on narrower screens.
- Put real user data in the main area. Choose lists, grouped sections, or boards based on the task. Use dividers for related rows and cards for distinct objects; avoid nesting a separate card around every row without a reason.
- Keep the primary action blue and text links blue. Destructive actions use the error color and require the existing confirmation pattern. Empty states explain the next useful action.
- Match the language and navigation already used in nearby pages. A page should feel like part of Kunal OS even when its content is unique.

## Interaction and implementation

- Support light and dark themes through the existing token mappings. Check text contrast, hover and focus states, mobile widths, and keyboard access.
- Preserve existing workflows and data behavior when restyling. Keep loading, saving, error, and empty states visible.
- Keep each React component and component file within the repository's 150-line limit; split focused sections into small components.
- After UI changes, compare the result with a neighboring dashboard in the browser when practical, then run lint and typecheck. Note any pre-existing warnings separately.

## Quick reference

The Goals dashboard is a useful example of the shared pattern: bordered white header, four metric cards, and goal lists grouped by time frame. Use its structure as a visual reference, not as a template that every page must copy.
