# Learning Tracker — System Design

**Status:** Proposed design  
**Companion document:** [PRD](PRD.md)  
**Scope:** P0 product and a path for P1 features

## 1. Design assumptions

- The application is a web app built in this repository with Next.js, React, and TypeScript.
- A learner's data must survive browser restarts and be available across their devices. This design therefore assumes an account and server-side persistence. If the product is intentionally single-device, the storage and authentication sections should be revised before implementation.
- One account owns its subjects. Sharing and collaboration are outside the first release.
- A topic has one rich-text note. Resources are separate titled links.
- The app starts with a single deployable web service and database. There is no need for queues, microservices, or a separate search service at this scale.

## 2. Architecture

```mermaid
flowchart LR
  Browser[Browser: pages and editor] --> Web[Next.js application]
  Web --> Auth[Authentication provider]
  Web --> Domain[Domain services and validation]
  Domain --> DB[(PostgreSQL)]
  Domain --> Search[Database full-text search]
  Search --> DB
```

The browser renders the dashboard and study pages and sends mutations to the server. Server-side domain services validate input, establish the current owner, enforce ownership, and perform database operations. PostgreSQL stores the hierarchy and note content. Search uses the same database, avoiding a second index to keep in sync.

The authenticated app mounts a Redux Toolkit provider for shared client UI state such as sidebar visibility. Each provider creates its own store. Persisted learning data continues to flow through server pages and API requests; Redux is not the source of truth for database records.

**Technology choices to make before coding:** select a PostgreSQL host, authentication provider, database access layer, and rich-text editor. Choose libraries only after reading the relevant installed Next.js documentation and checking compatibility with this project version. No database or authentication package is installed today.

## 3. Boundaries and responsibilities

| Layer | Responsibility |
| --- | --- |
| UI | Navigation, forms, note editing, optimistic feedback, keyboard and mobile behavior. Follow Atlassian Design System patterns. |
| Server entry points | Parse requests, require a session, call domain services, return stable errors. |
| Domain services | Validate titles and URLs, check ownership and archived state, calculate ordering, coordinate transactions. |
| Persistence | Store records, enforce foreign keys and uniqueness, run indexed list and search queries. |
| Authentication | Identify the learner; never trust an owner ID supplied by the browser. |

Read and write paths should use a shared domain layer, regardless of whether a screen ultimately uses a form action or an HTTP endpoint. External import/export can use HTTP endpoints because they handle files.

## 4. Data model

```mermaid
erDiagram
  USER ||--o{ SUBJECT : owns
  SUBJECT ||--o{ SECTION : contains
  SECTION ||--o{ TOPIC : contains
  TOPIC ||--o| NOTE : has
  TOPIC ||--o{ RESOURCE : references
```

| Table | Required fields and constraints |
| --- | --- |
| `users` | `id` primary key, external auth ID unique, creation timestamp. May be managed by the chosen auth provider. |
| `subjects` | `id`, `owner_id`, `title`, optional `description`, `position`, `archived_at`, timestamps. Index `(owner_id, archived_at, position)`. |
| `sections` | `id`, `subject_id`, `title`, `position`, timestamps. Index `(subject_id, position)`. |
| `topics` | `id`, `section_id`, `title`, `status`, `position`, timestamps. Status constrained to `not_started`, `learning`, `reviewing`, `completed`. Index `(section_id, position)` and `(status)`. |
| `notes` | `id`, `topic_id` unique, structured content, plain-text search content, `version`, timestamps. |
| `resources` | `id`, `topic_id`, `title`, `url`, `position`, timestamps. Index `(topic_id, position)`. |

Use stable opaque IDs and timestamps in UTC. `position` defines an explicit order; operations that reorder siblings or move a topic should update affected positions in a transaction. Foreign keys cascade on confirmed deletion. Do not allow a topic to move between different owners through an ID swap.

### P1 extensions

- Add `goal` and `target_date` to subjects; `priority` and `review_at` to topics.
- Add `topic_tasks`, `tags`, and `topic_tags` tables. Scope tags by owner.
- Add bookmarks with owner and target type/ID, or separate subject and topic bookmark tables if that gives stronger foreign keys.
- Add an activity log only when recent activity or history needs it; `updated_at` is enough for a simple recently edited list.

## 5. Ownership and security

Every query starts from the authenticated user. For a nested record, join through its parent chain to verify the subject belongs to that user. Return a generic not-found response for records the user cannot access. Writes to archived subjects fail until restoration.

Validate titles and descriptions for length and emptiness. Accept only `http:` and `https:` resource URLs. Store note content in a constrained editor format and render it safely; imported HTML must not be trusted. Apply CSRF protection according to the chosen Next.js and auth approach. Rate-limit sign-in and expensive search or import endpoints where appropriate. Do not put note contents or credentials in application logs.

## 6. Main read and write flows

### Create and organize

1. User creates a subject, section, or topic.
2. Server validates input and owner, then inserts at the end of the relevant sibling list.
3. UI refreshes the affected list and progress summary.

Reorder requests should submit the ordered IDs for one parent. The server checks that the list contains exactly that parent's current children before updating positions. Moving a topic checks both source and destination ownership and updates both lists in one transaction.

### Save a note

1. Editor keeps a local draft and marks it as unsaved.
2. After a short idle period, the client submits structured content and the last known `version`.
3. Server validates content, verifies ownership, and updates only when the version matches. It increments the version and updates searchable plain text in the same transaction.
4. Client shows Saving, Saved, or Failed. On version conflict, it preserves the local draft and offers a way to compare or retry; it never silently replaces either copy.

Autosave should also run when the editor loses focus. Navigation with an unsaved draft should show a warning. The editor's content size limit should be defined after choosing its format and testing realistic notes.

### Change status and calculate progress

Status changes update one topic. Progress is calculated from topic counts, not stored as a mutable percentage. Section progress is completed topics divided by all topics in that section. Subject progress uses all topics in all its sections. Empty containers display `0/0` and `0%`. Archived subjects are excluded from dashboard totals.

### Search

Search titles and note plain text for the current owner. Return ranked results with type, title, subject and section context, a short excerpt, and a destination URL. Include archived results with an archive label. Start with PostgreSQL full-text search and indexes; add a dedicated search service only if measured latency or relevance requires one. Limit and paginate results.

### Archive and delete

Archiving sets `archived_at` on a subject and leaves descendants intact. Restore clears it. Deletion first shows a count of affected sections and topics; after confirmation, the server rechecks ownership and deletes in a transaction. The UI cannot rely on a client-side confirmation alone.

## 7. Routes and screen data

| Route | Main data |
| --- | --- |
| `/` | Active subjects, aggregate progress, Learning and Reviewing topics. |
| `/subjects/[subjectId]` | Subject, ordered sections and topics, progress. |
| `/topics/[topicId]` | Breadcrumbs, status, note, resources. |
| `/search` | Query, filters, paginated results. |
| `/archive` | Archived subjects and restore actions. |
| `/reviews` (P1) | Due and overdue topics. |
| `/settings/data` (P1) | Export and import. |

Keep data access on the server and send only data needed by each screen. Paginate large topic lists and search results. Use cache invalidation after mutations so dashboard and subject progress do not show stale counts. Route behavior and caching must be implemented using this installed Next.js version's documentation.

## 8. Reliability and operations

- **Backups:** Enable automated database backups and test a restore before storing important notes. P1 export adds a user-controlled backup, but does not replace server backups.
- **Migrations:** Store schema migrations in the repository and apply them through the deployment process. Back up data before destructive migrations.
- **Errors:** Show actionable save failures in the UI. Log request IDs, operation, and safe error details without note bodies or secrets.
- **Monitoring:** Keep the existing health endpoint. Add error-rate and database availability monitoring when persistence is introduced.
- **Performance targets:** Aim for dashboard and subject pages to respond in under two seconds for a typical personal library, and search in under one second. Measure with realistic data before optimizing.
- **Accessibility:** Support keyboard navigation, clear focus, labels, status announcements for autosave, and mobile layouts using Atlassian Design System patterns.

## 9. Implementation sequence

1. Choose account, PostgreSQL, and editor providers; document their tradeoffs and data portability.
2. Add schema, migrations, owner checks, and domain services.
3. Build the subject, section, and topic hierarchy with ordering and status.
4. Add note autosave and resource links.
5. Add dashboard progress, search, archive, and deletion confirmation.
6. Verify persistence, ownership isolation, status math, reorder behavior, note conflict handling, mobile layout, and keyboard use.
7. Add P1 goals, reviews, tasks, tags, bookmarks, and import/export in small releases.

## 10. Open decisions

1. Is cross-device access required at launch? This determines whether accounts and hosted storage are mandatory.
2. Which database, auth, and editor providers fit the deployment and budget?
3. Should export be promoted from P1 to P0 given the value of personal notes?
4. Should note editing support images and code blocks? This affects storage, rendering, and import/export.
5. How should a note conflict be presented if the same topic is edited in two tabs or devices?

## Standalone goals workspace

The goals workspace stores independent records in `goals` with an owner, time frame, status, optional date, and optional parent goal. Parent links must point to a longer time frame owned by the same user. Deleting a parent retains its children and clears their parent links. The `/goals` page reads from the server and mutations use authenticated `/api/v1/goals` routes.
