# Learning Tracker — PostgreSQL Database Design

**Status:** Proposed P0 schema  
**Schema:** [db/schema.sql](db/schema.sql)  
**Related:** [PRD](PRD.md), [system design](SYSTEM_DESIGN.md)

## 1. Scope and assumptions

The schema supports one account owning many subjects, with **Subject → Section → Topic → Note/Resource**. It uses PostgreSQL 15 or later. Accounts are represented by `app_users`; authentication happens in the application or a chosen provider. The provider's stable user ID is stored as `(auth_provider, auth_subject)`. No passwords or session tokens belong in this schema.

The SQL file defines the P0 tables and indexes. P1 and P2 additions are described below and should arrive as separate migrations. The schema has not been applied to a database yet.

## 2. Entity relationships

```mermaid
erDiagram
  APP_USERS ||--o{ SUBJECTS : owns
  SUBJECTS ||--o{ SECTIONS : contains
  SECTIONS ||--o{ TOPICS : contains
  TOPICS ||--o| NOTES : has
  TOPICS ||--o{ RESOURCES : links
```

| Table | Purpose | Parent and deletion behavior |
| --- | --- | --- |
| `app_users` | Maps an authenticated identity to an internal UUID. | Deleting a user cascades through all owned content. Account deletion must require a separate explicit flow. |
| `subjects` | Top-level learning areas and archive state. | `owner_id` references `app_users`. |
| `sections` | Ordered groups within a subject. | Deleting a subject cascades to sections. |
| `topics` | Ordered learning units with a status. | Deleting a section cascades to topics. |
| `notes` | One structured note per topic. | `topic_id` is both primary and foreign key, enforcing one note at most. |
| `resources` | Ordered titled links on a topic. | Deleting a topic cascades to links. |

All IDs are UUIDs. All timestamps are `timestamptz` and should be displayed in the learner's timezone. `created_at` is set on insert; `updated_at` is maintained by database triggers. Titles, statuses, positions, and note versions have database checks so invalid values cannot bypass application validation.

## 3. Key design decisions

### Ownership

Only `subjects` carries `owner_id`; descendants inherit ownership through their parent chain. This avoids duplicate owner fields drifting out of sync. Every read or write of a section, topic, note, or resource must join back to `subjects` and filter by the authenticated user's internal ID. A client-supplied owner ID is never authoritative.

For example, a topic lookup must follow `topics → sections → subjects` and include `subjects.owner_id = $current_user_id`. Writes also check that the subject is not archived. If direct database access from the browser is later introduced, add and test row-level security policies for every table first; the current design assumes server-only database access.

### Ordering

`position` is a nonnegative integer scoped to a sibling list. Lists sort by `(position, id)` for stable output. Positions are intentionally not unique, allowing a transaction to update many rows during reorder without transient uniqueness failures. The server validates that a submitted reorder contains exactly the current sibling IDs, then writes sequential positions inside one transaction. Concurrent reorders of the same list should lock the parent row before validating and updating.

### Notes and conflicts

The editor's structured document is stored in `notes.content` as JSONB. `plain_text` contains text extracted and validated by the server from the same document for search. `version` supports optimistic concurrency: update with `WHERE topic_id = $id AND version = $expected`, increment `version`, and treat zero updated rows as a conflict. For the first save, insert a note with version 1; a concurrent insert is a conflict. Preserve the unsaved client draft in either case.

The exact JSON structure and maximum note size must be fixed after choosing the editor. The application must validate and safely render that structure. The database check only ensures a JSON object; it is not an HTML sanitizer.

### Search

Generated `tsvector` columns and GIN indexes cover subject titles and descriptions, section titles, topic titles, and note text. Search should use one `websearch_to_tsquery('english', $query)` value, join each match back to the owner, and combine the result sets. Rank title matches above note matches, return context, and paginate. English stemming is a launch assumption; change the text-search configuration if the app needs multilingual search. Very short terms and partial words may require a later trigram index.

### Progress and archive

Progress is calculated from `topics.status = 'completed'`; percentages are not stored. A section with no topics and a subject with no topics return `0/0` and `0%`. Dashboard totals filter `subjects.archived_at IS NULL`. Archived subjects stay in search and retain all descendants. The application blocks edits to archived content until restoration.

### Deletion

Foreign keys use `ON DELETE CASCADE` after the application has shown a clear confirmation and verified ownership. Deleting a subject therefore removes all its sections, topics, notes, and resources atomically. There is no soft delete beyond subject archiving in P0. Backups are still required for recovery from mistakes or data loss.

## 4. Query patterns and indexes

| Operation | Query path | Supporting index |
| --- | --- | --- |
| Dashboard subjects | `subjects` by owner and archive state, ordered | `subjects_owner_active_order_idx` |
| Subject outline | `sections` by subject, then `topics` by section | `sections_subject_order_idx`, `topics_section_order_idx` |
| Topic detail | `topics → sections → subjects`, then note/resources | Primary keys, `resources_topic_order_idx` |
| Status lists | Topics by status joined to owned active subjects | `topics_status_idx` plus parent keys |
| Search | Match generated vectors, then verify owner | Four GIN search indexes |

The status index is a starting point. If real query plans show it is not useful for a learner's dashboard, replace it with an index suited to the actual query. Do not add cached progress counters until measurements justify their consistency cost.

## 5. Transaction boundaries

- **Create child:** Lock the parent, verify owner and active state, choose the next position, insert.
- **Reorder or move:** Lock affected parent rows in stable ID order, verify ownership and complete sibling sets, update positions, commit.
- **Save note:** Verify owner and active state; update content, plain text, and version in one statement or transaction.
- **Change status:** Verify owner and active state, then update the topic. Progress reads immediately from committed topic rows.
- **Delete:** Fetch affected counts for confirmation, then on submit recheck owner and delete the root record. Counts shown to the user may have changed meanwhile; recheck if that matters to the confirmation text.

Use parameterized queries throughout. Keep transactions short; do not hold a transaction open while waiting for browser input.

## 6. P1 schema changes

| Feature | Proposed change |
| --- | --- |
| Goals | Add nullable `goal text` and `target_date date` to `subjects`. |
| Priority and reviews | Add `priority` with a constrained value and nullable `review_at timestamptz` to `topics`; index due reviews through owned subjects. |
| Tasks | Add `topic_tasks(id, topic_id, title, is_done, position, created_at, updated_at)`. |
| Tags | Add `tags(id, owner_id, name)` with owner-scoped unique normalized name; add `topic_tags(topic_id, tag_id)`. Validate matching ownership on writes. |
| Bookmarks | Use separate `subject_bookmarks` and `topic_bookmarks` with real foreign keys and unique `(owner_id, target_id)` pairs. |
| Export/import | No persistent tables required initially. Use a versioned export document; validate and preview it, then import within a transaction with fresh IDs. |

P2 study sessions, flashcards, practice questions, and attachments should each get their own tables. If attachments arrive, store file metadata in PostgreSQL and file bytes in object storage.

## 7. Migration and verification plan

1. Select the auth provider and database access layer. Confirm how its external subject maps to `app_users`.
2. Turn `db/schema.sql` into an initial versioned migration using the selected migration tool. Do not run it automatically on every server start.
3. Apply it to an empty PostgreSQL database and verify foreign keys, checks, generated search vectors, and triggers.
4. Seed two test users and verify that every read and mutation is owner-scoped, including nested IDs and move operations.
5. Test note version conflicts, concurrent reorders, cascading deletes, empty progress, archive behavior, and search ranking with realistic data.
6. Enable automatic backups and rehearse a restore before storing important notes.

## 8. Decisions to finalize

1. Authentication provider and whether the app creates `app_users` at first sign-in.
2. Rich-text editor format and maximum note size.
3. Whether English-only full-text search is sufficient.
4. Whether export belongs in P0 because the notes are important to retain.

## Standalone goals

Migration `0007_standalone_goals.sql` creates an owner-scoped `goals` table separate from subjects. It stores time frame, status, optional target date and parent goal. Parent ownership and longer-time-frame rules are checked by the application service. A parent deletion sets child `parent_id` to null.

## Todo categories

Migration `0008_todo_categories.sql` adds a required category name to each standalone todo. Existing rows receive General. Category names are owner-scoped in practice because todos are owner-scoped; users can type a new name when creating a task. Grouping compares names without case sensitivity.
