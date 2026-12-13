import { query } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { decodeCursor, encodeCursor } from "@/lib/validation";
import type { SearchResultDto } from "@/types/domain";

export type ArchiveFilter = "all" | "true" | "false";

interface SearchRow {
  type: "subject" | "section" | "topic" | "note";
  id: string;
  title: string;
  subject_id: string;
  subject_title: string;
  section_id: string | null;
  section_title: string | null;
  excerpt: string;
  is_archived: boolean;
  url: string;
  rank: number;
}

export async function searchContent(
  ownerId: string,
  opts: {
    q: string;
    archived?: ArchiveFilter;
    limit?: number;
    cursor?: string | null;
  }
): Promise<{ items: SearchResultDto[]; nextCursor: string | null }> {
  const q = opts.q.trim();
  if (!q || q.length > 200) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Search query q must be between 1 and 200 characters.",
      { fields: { q: "Required (1-200 characters)" } }
    );
  }

  const archived = opts.archived ?? "all";
  const limit = opts.limit ?? 20;

  let cursorRank = 1e9;
  let cursorType = "";
  let cursorId = "00000000-0000-0000-0000-000000000000";

  if (opts.cursor) {
    const decoded = decodeCursor<{ rank: number; type: string; id: string }>(
      opts.cursor
    );
    if (
      typeof decoded.rank !== "number" ||
      typeof decoded.type !== "string" ||
      typeof decoded.id !== "string"
    ) {
      throw new ApiError(400, "VALIDATION_ERROR", "Malformed pagination cursor.");
    }
    cursorRank = decoded.rank;
    cursorType = decoded.type;
    cursorId = decoded.id;
  }

  const archiveWhere =
    archived === "true"
      ? "AND sub.archived_at IS NOT NULL"
      : archived === "false"
        ? "AND sub.archived_at IS NULL"
        : "";

  const res = await query<SearchRow>(
    `WITH tsq AS (
       SELECT websearch_to_tsquery('english', $2) AS query
     ),
     combined AS (
       SELECT
         'subject'::text AS type,
         sub.id AS id,
         sub.title AS title,
         sub.id AS subject_id,
         sub.title AS subject_title,
         NULL::uuid AS section_id,
         NULL::text AS section_title,
         COALESCE(left(sub.description, 160), '') AS excerpt,
         (sub.archived_at IS NOT NULL) AS is_archived,
         ('/subjects/' || sub.id::text) AS url,
         (CASE WHEN lower(sub.title) = lower($2) THEN 100 ELSE 10 END
          + ts_rank(sub.search_vector, tsq.query))::float8 AS rank
       FROM subjects sub, tsq
       WHERE sub.owner_id = $1 ${archiveWhere}
         AND (sub.search_vector @@ tsq.query OR sub.title ILIKE '%' || $2 || '%')

       UNION ALL

       SELECT
         'section'::text AS type,
         sec.id AS id,
         sec.title AS title,
         sub.id AS subject_id,
         sub.title AS subject_title,
         sec.id AS section_id,
         sec.title AS section_title,
         ''::text AS excerpt,
         (sub.archived_at IS NOT NULL) AS is_archived,
         ('/subjects/' || sub.id::text || '#section-' || sec.id::text) AS url,
         (CASE WHEN lower(sec.title) = lower($2) THEN 90 ELSE 8 END
          + ts_rank(sec.search_vector, tsq.query))::float8 AS rank
       FROM sections sec
       JOIN subjects sub ON sub.id = sec.subject_id, tsq
       WHERE sub.owner_id = $1 ${archiveWhere}
         AND (sec.search_vector @@ tsq.query OR sec.title ILIKE '%' || $2 || '%')

       UNION ALL

       SELECT
         'topic'::text AS type,
         top.id AS id,
         top.title AS title,
         sub.id AS subject_id,
         sub.title AS subject_title,
         sec.id AS section_id,
         sec.title AS section_title,
         ''::text AS excerpt,
         (sub.archived_at IS NOT NULL) AS is_archived,
         ('/topics/' || top.id::text) AS url,
         (CASE WHEN lower(top.title) = lower($2) THEN 95 ELSE 9 END
          + ts_rank(top.search_vector, tsq.query))::float8 AS rank
       FROM topics top
       JOIN sections sec ON sec.id = top.section_id
       JOIN subjects sub ON sub.id = sec.subject_id, tsq
       WHERE sub.owner_id = $1 ${archiveWhere}
         AND (top.search_vector @@ tsq.query OR top.title ILIKE '%' || $2 || '%')

       UNION ALL

       SELECT
         'note'::text AS type,
         top.id AS id,
         top.title AS title,
         sub.id AS subject_id,
         sub.title AS subject_title,
         sec.id AS section_id,
         sec.title AS section_title,
         ts_headline(
           'english',
           n.plain_text,
           tsq.query,
           'MaxWords=24, MinWords=8, ShortWord=3'
         ) AS excerpt,
         (sub.archived_at IS NOT NULL) AS is_archived,
         ('/topics/' || top.id::text) AS url,
         (2 + ts_rank(n.search_vector, tsq.query))::float8 AS rank
       FROM notes n
       JOIN topics top ON top.id = n.topic_id
       JOIN sections sec ON sec.id = top.section_id
       JOIN subjects sub ON sub.id = sec.subject_id, tsq
       WHERE sub.owner_id = $1 ${archiveWhere}
         AND (n.search_vector @@ tsq.query OR n.plain_text ILIKE '%' || $2 || '%')
     )
     SELECT * FROM combined
     WHERE (rank < $3 OR (rank = $3 AND (type > $4 OR (type = $4 AND id > $5::uuid))))
     ORDER BY rank DESC, type ASC, id ASC
     LIMIT $6`,
    [ownerId, q, cursorRank, cursorType, cursorId, limit + 1]
  );

  const hasMore = res.rows.length > limit;
  const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
  const items: SearchResultDto[] = rows.map((r) => ({
    type: r.type,
    id: r.id,
    title: r.title,
    subject: { id: r.subject_id, title: r.subject_title },
    section:
      r.section_id && r.section_title
        ? { id: r.section_id, title: r.section_title }
        : null,
    excerpt: r.excerpt.replace(/<\/?b>/g, ""),
    isArchived: r.is_archived,
    url: r.url,
  }));

  const last = rows[rows.length - 1];
  const nextCursor =
    hasMore && last
      ? encodeCursor({ rank: last.rank, type: last.type, id: last.id })
      : null;

  return { items, nextCursor };
}
