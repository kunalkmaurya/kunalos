# Learning Tracker — API Design

**Status:** Proposed contract  
**Scope:** P0 HTTP API, with P1 additions outlined  
**Related:** [PRD](PRD.md), [system design](SYSTEM_DESIGN.md), [database design](DATABASE_DESIGN.md)

## 1. Conventions

- Base path: `/api/v1`. All examples use JSON unless stated otherwise.
- The API is called by the web app. The server obtains the current learner from an authenticated session cookie; clients never send an `ownerId`.
- Mutation requests require the CSRF protection provided by the selected authentication approach. Cookies use `Secure`, `HttpOnly`, and an appropriate `SameSite` policy in production.
- IDs are opaque UUID strings. Dates are ISO 8601 UTC timestamps; date-only goals use `YYYY-MM-DD`.
- `createdAt` and `updatedAt` are server generated. Clients cannot set them.
- Request body fields not listed for an operation are rejected. Strings are trimmed where specified below.
- Creation requests return `201 Created` with the created resource and `Location`. Action requests such as archive, restore, and move return `200` with the updated resource. `GET` and successful `PATCH` return `200`; successful `DELETE` returns `204 No Content`. Reorder requests return `200` with the updated ordered IDs.
- The API is versioned so a future incompatible contract can use `/api/v2`. Additive fields do not require a new version.

### Common response shapes

```json
{
  "data": { "id": "8b5fc757-7316-4c39-9b7c-c5e8eb8d7735" }
}
```

Lists return `data` as an array and `page` as `{ "nextCursor": "opaque-or-null" }`. The server caps `limit` at 100 and defaults to 20. Cursor values are opaque and tied to the sort order and filters; clients must not construct them. A malformed cursor returns `400`.

Errors use one stable format:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title is required.",
    "fields": { "title": "Required" },
    "requestId": "req_123"
  }
}
```

| Status | Meaning | Example code |
| --- | --- | --- |
| 400 | Invalid syntax, query, or body | `VALIDATION_ERROR` |
| 401 | No valid session | `UNAUTHENTICATED` |
| 403 | Valid session but blocked action, such as editing archived content | `ARCHIVED_READ_ONLY` |
| 404 | Missing resource or resource owned by another learner | `NOT_FOUND` |
| 409 | Concurrent edit or reorder conflict | `VERSION_CONFLICT`, `LIST_CHANGED` |
| 413 | Note or import exceeds allowed size | `PAYLOAD_TOO_LARGE` |
| 429 | Rate limit reached | `RATE_LIMITED` |
| 500 | Unexpected server failure | `INTERNAL_ERROR` |

Never include note bodies, credentials, SQL details, or another learner's data in an error. A caller gets the same `404` whether a nested ID is absent or belongs to another learner.

## 2. Resource representations

```ts
type TopicStatus = "not_started" | "learning" | "reviewing" | "completed";
type Progress = { completed: number; total: number; percent: number };

type Subject = {
  id: string; title: string; description: string | null;
  position: number; archivedAt: string | null;
  progress: Progress; createdAt: string; updatedAt: string;
};
type Section = {
  id: string; subjectId: string; title: string; position: number;
  progress: Progress; createdAt: string; updatedAt: string;
};
type Topic = {
  id: string; sectionId: string; title: string; status: TopicStatus;
  position: number; createdAt: string; updatedAt: string;
};
type Note = {
  topicId: string; content: object; version: number;
  createdAt: string; updatedAt: string;
};
type Resource = {
  id: string; topicId: string; title: string; url: string;
  position: number; createdAt: string; updatedAt: string;
};
```

`percent` is an integer rounded to the nearest whole percent; empty containers return `{ "completed": 0, "total": 0, "percent": 0 }`. Progress is calculated from completed topics and is never accepted in a write request. Note `content` follows a versioned editor document format to be chosen before implementation; its exact schema and maximum size remain open decisions.

## 3. Dashboard

### `GET /api/v1/dashboard`

Returns active subject cards, overall progress, and the most recently updated Learning and Reviewing topics. The initial response limits each topic group to 10 items; the subject list is paginated separately through the subjects endpoint.

```json
{
  "data": {
    "progress": { "completed": 12, "total": 30, "percent": 40 },
    "subjects": [],
    "learningTopics": [],
    "reviewingTopics": []
  }
}
```

Archived subjects do not contribute to these counts or lists.

## 4. Subjects

| Method and path | Purpose | Body or query |
| --- | --- | --- |
| `GET /api/v1/subjects` | List subjects | `archived=false|true`, `limit`, `cursor`; default active only. |
| `POST /api/v1/subjects` | Create at end of active list | `{ "title": string, "description"?: string }` |
| `GET /api/v1/subjects/{subjectId}` | Subject detail | Returns subject and ordered sections; topics are fetched per section or via the outline endpoint. |
| `GET /api/v1/subjects/{subjectId}/outline` | Full hierarchy for subject page | Subject, sections, and topics in position order; paginate if the hierarchy grows large. |
| `PATCH /api/v1/subjects/{subjectId}` | Change title or description | Any nonempty subset of `{ "title", "description" }`; `description: null` clears it. |
| `POST /api/v1/subjects/{subjectId}/archive` | Archive | Empty body; returns updated subject. |
| `POST /api/v1/subjects/{subjectId}/restore` | Restore | Empty body; returns updated subject. |
| `DELETE /api/v1/subjects/{subjectId}` | Delete confirmed subject and descendants | No body. |
| `PUT /api/v1/subjects/order` | Reorder active subjects | `{ "ids": [uuid, ...] }`; complete ordered set required. |

Titles are 1–160 characters after trimming; description is at most 2,000 characters. Archive and restore are idempotent: repeating the same action returns the current subject. Deletion is irreversible through the API. The UI must show affected counts before calling it; the server still rechecks ownership.

## 5. Sections

| Method and path | Purpose | Body |
| --- | --- | --- |
| `GET /api/v1/subjects/{subjectId}/sections` | List ordered sections and progress | None. |
| `POST /api/v1/subjects/{subjectId}/sections` | Create section at end | `{ "title": string }` |
| `GET /api/v1/sections/{sectionId}` | Section detail | None. |
| `PATCH /api/v1/sections/{sectionId}` | Rename | `{ "title": string }` |
| `DELETE /api/v1/sections/{sectionId}` | Delete section and its topics | None. |
| `PUT /api/v1/subjects/{subjectId}/sections/order` | Reorder sections | `{ "ids": [uuid, ...] }` |

The server validates that a reorder list contains every current section exactly once. If the list changed since the client loaded it, return `409 LIST_CHANGED` and the client reloads the list. Empty lists are valid.

## 6. Topics

| Method and path | Purpose | Body or query |
| --- | --- | --- |
| `GET /api/v1/sections/{sectionId}/topics` | List ordered topics | `limit`, `cursor`; default order is position. |
| `POST /api/v1/sections/{sectionId}/topics` | Create topic at end | `{ "title": string }` |
| `GET /api/v1/topics/{topicId}` | Topic detail with breadcrumbs | Returns topic, subject and section summaries, note metadata, and resources. |
| `PATCH /api/v1/topics/{topicId}` | Rename or change status | Any nonempty subset of `{ "title", "status" }`. |
| `DELETE /api/v1/topics/{topicId}` | Delete topic and attached data | None. |
| `PUT /api/v1/sections/{sectionId}/topics/order` | Reorder topics | `{ "ids": [uuid, ...] }` |
| `POST /api/v1/topics/{topicId}/move` | Move to another section in same account | `{ "targetSectionId": uuid, "targetIndex": number }` |

`targetIndex` is zero based and may equal the target list's length to append. The server checks ownership and active state for both source and destination subjects, then updates positions in one transaction. A status update affects progress immediately. A topic may have no note and no resources.

## 7. Notes

| Method and path | Purpose |
| --- | --- |
| `GET /api/v1/topics/{topicId}/note` | Return the note or `data: null` if it has not been created. |
| `PUT /api/v1/topics/{topicId}/note` | Create or replace the note with optimistic concurrency. |

For the first save, send `expectedVersion: null`. For later saves, send the last version returned by the server:

```json
{
  "expectedVersion": 3,
  "content": { "type": "doc", "content": [] }
}
```

The server validates the editor document, derives `plain_text`, and stores both together. A successful response returns the full `Note` with the next version. If the version does not match, return `409 VERSION_CONFLICT` with the current server `version` and `updatedAt` in `error.details`; do not include the server note body in an error. The client preserves its unsaved draft and can fetch the current note for comparison. Autosave should debounce requests and avoid overlapping saves for one topic.

## 8. Resources

| Method and path | Purpose | Body |
| --- | --- | --- |
| `GET /api/v1/topics/{topicId}/resources` | List ordered links | None. |
| `POST /api/v1/topics/{topicId}/resources` | Add link at end | `{ "title": string, "url": string }` |
| `PATCH /api/v1/resources/{resourceId}` | Edit link | Any nonempty subset of `{ "title", "url" }`. |
| `DELETE /api/v1/resources/{resourceId}` | Remove link | None. |
| `PUT /api/v1/topics/{topicId}/resources/order` | Reorder links | `{ "ids": [uuid, ...] }` |

Resource titles are 1–200 characters. URLs must parse as `http:` or `https:` and be at most 2,048 characters; the database length check is only a second guard. The API does not fetch or preview user supplied URLs in P0.

## 9. Search

### `GET /api/v1/search?q={query}&limit=20&cursor={cursor}`

Searches subject titles/descriptions, section titles, topic titles, and note text belonging to the current learner. `q` is required, trimmed, and limited to 200 characters. Empty queries return `400`. Results include archived content with `isArchived: true`; the UI may filter it with `archived=false|true|all` (default `all`).

```json
{
  "data": [
    {
      "type": "topic",
      "id": "8b5fc757-7316-4c39-9b7c-c5e8eb8d7735",
      "title": "Binary Search Trees",
      "subject": { "id": "...", "title": "Data Structures" },
      "section": { "id": "...", "title": "Trees" },
      "excerpt": "...searches the left or right subtree...",
      "isArchived": false,
      "url": "/topics/8b5fc757-7316-4c39-9b7c-c5e8eb8d7735"
    }
  ],
  "page": { "nextCursor": null }
}
```

A note hit links to its topic and uses `type: "note"`; a subject or section hit uses its own type. Ranking favors exact title matches, then other title matches, then note text. Search results are paginated with a stable sort key and ID as a tie breaker.

## 10. Consistency, caching, and limits

- Mutations return committed state. The client refreshes related subject, dashboard, and search data after writes.
- Authenticated study data uses private, non-shared caching. Responses containing notes and search results should use `Cache-Control: private, no-store` unless a later design proves a safe alternative.
- Reorder operations are atomic. Concurrent changes return `409`; the client reloads before retrying.
- Limits for note content, requests per minute, and hierarchy size must be chosen from realistic usage before implementation. The server must enforce them; the UI should explain them.
- `DELETE` requests are not retried automatically. Note saves may be retried only after checking version and preserving the local draft.

## 11. P1 endpoints

| Feature | Proposed contract |
| --- | --- |
| Goals | Add `goal` and `targetDate` to subject `PATCH` and subject responses. |
| Priority and review date | Add `priority` and `reviewAt` to topic `PATCH` and topic responses. |
| Review queue | `GET /api/v1/reviews?dueBefore=...&limit=...&cursor=...`; topic `PATCH` clears or reschedules `reviewAt`. |
| Tasks | `GET/POST /api/v1/topics/{topicId}/tasks`; `PATCH/DELETE /api/v1/tasks/{taskId}`. |
| Tags | `GET/POST /api/v1/tags`; `PATCH/DELETE /api/v1/tags/{tagId}`; `PUT /api/v1/topics/{topicId}/tags` with complete tag ID set. |
| Bookmarks | `GET /api/v1/bookmarks`; `PUT/DELETE` a subject or topic bookmark by target ID. |
| Export | `GET /api/v1/export` returns a versioned JSON file for the current user. |
| Import | `POST /api/v1/import/preview` validates and counts a JSON upload; `POST /api/v1/import` applies an explicitly selected import mode. |

Import must never silently overwrite existing data. Its final mode, file size limit, and conflict rules require a separate design before implementation.

## 12. Open decisions

1. Which authentication provider and session mechanism will be used?
2. Which rich-text document schema and maximum note size will the API accept?
3. Should the subject outline endpoint return the whole hierarchy or use pagination from launch?
4. Should reorder requests include an explicit list version for stronger concurrency control? The current contract detects changed ID sets but not two simultaneous reorders of the same set.
5. What rate limits and data size limits fit expected personal usage?

## Standalone goals API

`GET /api/v1/goals` returns all goals for the signed-in user. `POST /api/v1/goals` creates one. `PATCH /api/v1/goals/{goalId}` replaces its editable fields; `DELETE` removes it and unlinks children. Create and update require `title` (1–160 characters), nullable `description` (up to 2,000), `horizon` (`ten_year`, `five_year`, `two_year`, `one_year`, `month`, `week`), `status` (`not_started`, `in_progress`, `paused`, `completed`), nullable `targetDate` (YYYY-MM-DD), and nullable `parentId` (UUID). A parent must belong to the same user and have a longer time frame. These goals have no subject or topic relationship.

## Standalone todo categories

`GET /api/v1/todos` includes `category` on each standalone todo. `POST /api/v1/todos` requires a nonblank category of at most 80 characters. `PATCH /api/v1/todos/{todoId}` accepts the same category field. The service scopes all reads and writes to the authenticated owner.
