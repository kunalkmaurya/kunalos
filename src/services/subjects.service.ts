import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { computeProgress } from "@/lib/progress";
import { decodeCursor, encodeCursor } from "@/lib/validation";
import { assertOwnedSubject } from "@/services/ownership";
import type {
  DashboardDto,
  SectionDto,
  SubjectDto,
  TagDto,
  TopicDto,
  TopicPriority,
  TopicStatus,
  TopicSummaryDto,
} from "@/types/domain";

interface SubjectRow {
  id: string;
  title: string;
  description: string | null;
  goal: string | null;
  target_date: Date | string | null;
  position: number;
  archived_at: Date | null;
  created_at: Date;
  updated_at: Date;
  completed_count: string;
  total_count: string;
  is_bookmarked?: boolean;
}

function formatDateOnly(val: Date | string | null): string | null {
  if (!val) return null;
  if (typeof val === "string") return val.slice(0, 10);
  return val.toISOString().slice(0, 10);
}

export function mapSubjectRow(row: SubjectRow): SubjectDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    goal: row.goal,
    targetDate: formatDateOnly(row.target_date),
    position: row.position,
    archivedAt: row.archived_at ? row.archived_at.toISOString() : null,
    progress: computeProgress(Number(row.completed_count), Number(row.total_count)),
    ...(row.is_bookmarked !== undefined ? { isBookmarked: row.is_bookmarked } : {}),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

const SUBJECT_SELECT = `
  SELECT
    s.id, s.title, s.description, s.goal, s.target_date, s.position,
    s.archived_at, s.created_at, s.updated_at,
    COUNT(t.id) FILTER (WHERE t.status = 'completed')::text AS completed_count,
    COUNT(t.id)::text AS total_count,
    EXISTS (
      SELECT 1 FROM subject_bookmarks sb
      WHERE sb.owner_id = s.owner_id AND sb.subject_id = s.id
    ) AS is_bookmarked
  FROM subjects s
  LEFT JOIN sections sec ON sec.subject_id = s.id
  LEFT JOIN topics t ON t.section_id = sec.id
`;

export async function listSubjects(
  ownerId: string,
  opts: { archived?: boolean; limit?: number; cursor?: string | null }
): Promise<{ items: SubjectDto[]; nextCursor: string | null }> {
  const archived = opts.archived ?? false;
  const limit = opts.limit ?? 20;
  const archiveCond = archived ? "s.archived_at IS NOT NULL" : "s.archived_at IS NULL";

  let cursorPos = -1;
  let cursorId = "00000000-0000-0000-0000-000000000000";
  if (opts.cursor) {
    const decoded = decodeCursor<{ position: number; id: string }>(opts.cursor);
    if (typeof decoded.position !== "number" || typeof decoded.id !== "string") {
      throw new ApiError(400, "VALIDATION_ERROR", "Malformed pagination cursor.");
    }
    cursorPos = decoded.position;
    cursorId = decoded.id;
  }

  const res = await query<SubjectRow>(
    `${SUBJECT_SELECT}
     WHERE s.owner_id = $1 AND ${archiveCond}
       AND (s.position > $2 OR (s.position = $2 AND s.id > $3))
     GROUP BY s.id
     ORDER BY s.position ASC, s.id ASC
     LIMIT $4`,
    [ownerId, cursorPos, cursorId, limit + 1]
  );

  const hasMore = res.rows.length > limit;
  const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
  const items = rows.map(mapSubjectRow);
  const last = rows[rows.length - 1];
  const nextCursor =
    hasMore && last ? encodeCursor({ position: last.position, id: last.id }) : null;

  return { items, nextCursor };
}

export async function getSubjectById(
  ownerId: string,
  subjectId: string
): Promise<SubjectDto> {
  const res = await query<SubjectRow>(
    `${SUBJECT_SELECT}
     WHERE s.id = $1 AND s.owner_id = $2
     GROUP BY s.id`,
    [subjectId, ownerId]
  );
  if (!res.rows[0]) {
    throw new ApiError(404, "NOT_FOUND", "Subject not found.");
  }
  return mapSubjectRow(res.rows[0]);
}

export async function getSubjectOutline(
  ownerId: string,
  subjectId: string
): Promise<{
  subject: SubjectDto;
  sections: Array<SectionDto & { topics: TopicDto[] }>;
}> {
  const subject = await getSubjectById(ownerId, subjectId);

  const secRes = await query<{
    id: string;
    subject_id: string;
    title: string;
    position: number;
    created_at: Date;
    updated_at: Date;
  }>(
    `SELECT id, subject_id, title, position, created_at, updated_at
     FROM sections
     WHERE subject_id = $1
     ORDER BY position ASC, id ASC`,
    [subjectId]
  );

  const topRes = await query<{
    id: string;
    section_id: string;
    title: string;
    status: TopicStatus;
    priority: TopicPriority;
    review_at: Date | null;
    position: number;
    created_at: Date;
    updated_at: Date;
    is_bookmarked: boolean;
  }>(
    `SELECT t.id, t.section_id, t.title, t.status, t.priority, t.review_at,
            t.position, t.created_at, t.updated_at,
            EXISTS (
              SELECT 1 FROM topic_bookmarks tb
              WHERE tb.owner_id = $2 AND tb.topic_id = t.id
            ) AS is_bookmarked
     FROM topics t
     JOIN sections sec ON sec.id = t.section_id
     WHERE sec.subject_id = $1
     ORDER BY t.position ASC, t.id ASC`,
    [subjectId, ownerId]
  );

  const tagRes = await query<{
    topic_id: string;
    id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `SELECT tt.topic_id, tg.id, tg.name, tg.created_at, tg.updated_at
     FROM topic_tags tt
     JOIN tags tg ON tg.id = tt.tag_id
     JOIN topics t ON t.id = tt.topic_id
     JOIN sections sec ON sec.id = t.section_id
     WHERE sec.subject_id = $1 AND tg.owner_id = $2
     ORDER BY tg.name ASC`,
    [subjectId, ownerId]
  );

  const tagsByTopic = new Map<string, TagDto[]>();
  for (const row of tagRes.rows) {
    const list = tagsByTopic.get(row.topic_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    });
    tagsByTopic.set(row.topic_id, list);
  }

  const topicsBySection = new Map<string, TopicDto[]>();
  for (const t of topRes.rows) {
    const list = topicsBySection.get(t.section_id) ?? [];
    list.push({
      id: t.id,
      sectionId: t.section_id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      reviewAt: t.review_at ? t.review_at.toISOString() : null,
      position: t.position,
      tags: tagsByTopic.get(t.id) ?? [],
      isBookmarked: t.is_bookmarked,
      createdAt: t.created_at.toISOString(),
      updatedAt: t.updated_at.toISOString(),
    });
    topicsBySection.set(t.section_id, list);
  }

  const sections = secRes.rows.map((sec) => {
    const topics = topicsBySection.get(sec.id) ?? [];
    const completed = topics.filter((t) => t.status === "completed").length;
    return {
      id: sec.id,
      subjectId: sec.subject_id,
      title: sec.title,
      position: sec.position,
      progress: computeProgress(completed, topics.length),
      createdAt: sec.created_at.toISOString(),
      updatedAt: sec.updated_at.toISOString(),
      topics,
    };
  });

  return { subject, sections };
}

export async function createSubject(
  ownerId: string,
  input: {
    title: string;
    description?: string | null;
    goal?: string | null;
    targetDate?: string | null;
  }
): Promise<SubjectDto> {
  const createdId = await withTransaction(async (client) => {
    await client.query(`SELECT id FROM app_users WHERE id = $1 FOR UPDATE`, [
      ownerId,
    ]);
    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM subjects
       WHERE owner_id = $1 AND archived_at IS NULL`,
      [ownerId]
    );
    const nextPos = posRes.rows[0]?.next_pos ?? 0;

    const ins = await client.query<{ id: string }>(
      `INSERT INTO subjects (owner_id, title, description, goal, target_date, position)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        ownerId,
        input.title,
        input.description ?? null,
        input.goal ?? null,
        input.targetDate ?? null,
        nextPos,
      ]
    );
    return ins.rows[0].id;
  });

  return getSubjectById(ownerId, createdId);
}

export async function updateSubject(
  ownerId: string,
  subjectId: string,
  input: {
    title?: string;
    description?: string | null;
    goal?: string | null;
    targetDate?: string | null;
  }
): Promise<SubjectDto> {
  await assertOwnedSubject(ownerId, subjectId, { requireActive: true });

  const sets: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) {
    sets.push(`title = $${idx++}`);
    params.push(input.title);
  }
  if (input.description !== undefined) {
    sets.push(`description = $${idx++}`);
    params.push(input.description);
  }
  if (input.goal !== undefined) {
    sets.push(`goal = $${idx++}`);
    params.push(input.goal);
  }
  if (input.targetDate !== undefined) {
    sets.push(`target_date = $${idx++}`);
    params.push(input.targetDate);
  }

  if (sets.length > 0) {
    params.push(subjectId, ownerId);
    await query(
      `UPDATE subjects SET ${sets.join(", ")} WHERE id = $${idx++} AND owner_id = $${idx}`,
      params
    );
  }

  return getSubjectById(ownerId, subjectId);
}

export async function archiveSubject(
  ownerId: string,
  subjectId: string
): Promise<SubjectDto> {
  await assertOwnedSubject(ownerId, subjectId);
  await query(
    `UPDATE subjects SET archived_at = COALESCE(archived_at, now()) WHERE id = $1 AND owner_id = $2`,
    [subjectId, ownerId]
  );
  return getSubjectById(ownerId, subjectId);
}

export async function restoreSubject(
  ownerId: string,
  subjectId: string
): Promise<SubjectDto> {
  await assertOwnedSubject(ownerId, subjectId);
  await query(
    `UPDATE subjects SET archived_at = NULL WHERE id = $1 AND owner_id = $2`,
    [subjectId, ownerId]
  );
  return getSubjectById(ownerId, subjectId);
}

export async function getSubjectDeleteImpact(
  ownerId: string,
  subjectId: string
): Promise<{ sections: number; topics: number; notes: number; resources: number }> {
  await assertOwnedSubject(ownerId, subjectId);
  const res = await query<{
    sections: string;
    topics: string;
    notes: string;
    resources: string;
  }>(
    `SELECT
       COUNT(DISTINCT sec.id)::text AS sections,
       COUNT(DISTINCT t.id)::text AS topics,
       COUNT(DISTINCT n.topic_id)::text AS notes,
       COUNT(DISTINCT r.id)::text AS resources
     FROM subjects sub
     LEFT JOIN sections sec ON sec.subject_id = sub.id
     LEFT JOIN topics t ON t.section_id = sec.id
     LEFT JOIN notes n ON n.topic_id = t.id
     LEFT JOIN resources r ON r.topic_id = t.id
     WHERE sub.id = $1 AND sub.owner_id = $2`,
    [subjectId, ownerId]
  );
  const row = res.rows[0];
  return {
    sections: Number(row?.sections ?? 0),
    topics: Number(row?.topics ?? 0),
    notes: Number(row?.notes ?? 0),
    resources: Number(row?.resources ?? 0),
  };
}

export async function deleteSubject(
  ownerId: string,
  subjectId: string
): Promise<void> {
  const res = await query(
    `DELETE FROM subjects WHERE id = $1 AND owner_id = $2`,
    [subjectId, ownerId]
  );
  if (res.rowCount === 0) {
    throw new ApiError(404, "NOT_FOUND", "Subject not found.");
  }
}

export async function reorderSubjects(
  ownerId: string,
  orderedIds: string[]
): Promise<string[]> {
  return withTransaction(async (client) => {
    await client.query(`SELECT id FROM app_users WHERE id = $1 FOR UPDATE`, [
      ownerId,
    ]);
    const current = await client.query<{ id: string }>(
      `SELECT id FROM subjects WHERE owner_id = $1 AND archived_at IS NULL`,
      [ownerId]
    );
    const currentIds = current.rows.map((r) => r.id);

    if (
      currentIds.length !== orderedIds.length ||
      new Set(orderedIds).size !== currentIds.length ||
      !currentIds.every((id) => orderedIds.includes(id))
    ) {
      throw new ApiError(
        409,
        "LIST_CHANGED",
        "The active subject list changed. Reload and try again."
      );
    }

    for (let i = 0; i < orderedIds.length; i += 1) {
      await client.query(
        `UPDATE subjects SET position = $1 WHERE id = $2 AND owner_id = $3`,
        [i, orderedIds[i], ownerId]
      );
    }

    return orderedIds;
  });
}

async function fetchTopicSummaries(
  ownerId: string,
  whereExtra: string,
  orderBy: string,
  limit: number
): Promise<TopicSummaryDto[]> {
  const res = await query<{
    id: string;
    section_id: string;
    title: string;
    status: TopicStatus;
    priority: TopicPriority;
    review_at: Date | null;
    position: number;
    created_at: Date;
    updated_at: Date;
    subject_id: string;
    subject_title: string;
    subject_archived_at: Date | null;
    section_title: string;
  }>(
    `SELECT t.id, t.section_id, t.title, t.status, t.priority, t.review_at,
            t.position, t.created_at, t.updated_at,
            sub.id AS subject_id, sub.title AS subject_title,
            sub.archived_at AS subject_archived_at,
            sec.title AS section_title
     FROM topics t
     JOIN sections sec ON sec.id = t.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE sub.owner_id = $1 AND sub.archived_at IS NULL ${whereExtra}
     ORDER BY ${orderBy}
     LIMIT $2`,
    [ownerId, limit]
  );

  return res.rows.map((r) => ({
    id: r.id,
    sectionId: r.section_id,
    title: r.title,
    status: r.status,
    priority: r.priority,
    reviewAt: r.review_at ? r.review_at.toISOString() : null,
    position: r.position,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
    subject: {
      id: r.subject_id,
      title: r.subject_title,
      archivedAt: r.subject_archived_at ? r.subject_archived_at.toISOString() : null,
    },
    section: {
      id: r.section_id,
      title: r.section_title,
    },
  }));
}

export async function getDashboard(ownerId: string): Promise<DashboardDto> {
  const [
    totalsRes,
    subjectsPage,
    learningTopics,
    reviewingTopics,
    dueRes,
    recentTopics,
    bookmarkedSubRes,
    bookmarkedTopRes,
  ] = await Promise.all([
    query<{ completed: string; total: string }>(
      `SELECT
         COUNT(t.id) FILTER (WHERE t.status = 'completed')::text AS completed,
         COUNT(t.id)::text AS total
       FROM topics t
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects sub ON sub.id = sec.subject_id
       WHERE sub.owner_id = $1 AND sub.archived_at IS NULL`,
      [ownerId]
    ),
    listSubjects(ownerId, { archived: false, limit: 20 }),
    fetchTopicSummaries(
      ownerId,
      "AND t.status = 'learning'",
      "CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END ASC, t.updated_at DESC",
      10
    ),
    fetchTopicSummaries(
      ownerId,
      "AND t.status = 'reviewing'",
      "CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END ASC, t.updated_at DESC",
      10
    ),
    query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM topics t
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects sub ON sub.id = sec.subject_id
       WHERE sub.owner_id = $1 AND sub.archived_at IS NULL
         AND t.review_at IS NOT NULL AND t.review_at <= now()`,
      [ownerId]
    ),
    fetchTopicSummaries(ownerId, "", "t.updated_at DESC", 6),
    query<SubjectRow>(
      `${SUBJECT_SELECT}
       JOIN subject_bookmarks sb2 ON sb2.subject_id = s.id AND sb2.owner_id = $1
       WHERE s.owner_id = $1 AND s.archived_at IS NULL
       GROUP BY s.id, sb2.created_at
       ORDER BY sb2.created_at DESC
       LIMIT 10`,
      [ownerId]
    ),
    fetchTopicSummaries(
      ownerId,
      "AND EXISTS (SELECT 1 FROM topic_bookmarks tb WHERE tb.owner_id = $1 AND tb.topic_id = t.id)",
      "t.updated_at DESC",
      10
    ),
  ]);

  const totals = totalsRes.rows[0];
  return {
    progress: computeProgress(
      Number(totals?.completed ?? 0),
      Number(totals?.total ?? 0)
    ),
    subjects: subjectsPage.items,
    learningTopics,
    reviewingTopics,
    dueReviewCount: Number(dueRes.rows[0]?.count ?? 0),
    recentTopics,
    bookmarks: {
      subjects: bookmarkedSubRes.rows.map(mapSubjectRow),
      topics: bookmarkedTopRes,
    },
  };
}
