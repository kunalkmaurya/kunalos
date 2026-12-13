import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { decodeCursor, encodeCursor } from "@/lib/validation";
import { assertOwnedSection, assertOwnedTopic } from "@/services/ownership";
import type {
  NoteDto,
  ResourceDto,
  TagDto,
  TaskDto,
  TopicDto,
  TopicPriority,
  TopicStatus,
  TopicSummaryDto,
} from "@/types/domain";

interface TopicRow {
  id: string;
  section_id: string;
  title: string;
  status: TopicStatus;
  priority: TopicPriority;
  review_at: Date | null;
  position: number;
  created_at: Date;
  updated_at: Date;
}

function mapTopicRow(row: TopicRow): TopicDto {
  return {
    id: row.id,
    sectionId: row.section_id,
    title: row.title,
    status: row.status,
    priority: row.priority,
    reviewAt: row.review_at ? row.review_at.toISOString() : null,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listTopics(
  ownerId: string,
  sectionId: string,
  opts: { limit?: number; cursor?: string | null }
): Promise<{ items: TopicDto[]; nextCursor: string | null }> {
  await assertOwnedSection(ownerId, sectionId);
  const limit = opts.limit ?? 20;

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

  const res = await query<TopicRow>(
    `SELECT id, section_id, title, status, priority, review_at, position, created_at, updated_at
     FROM topics
     WHERE section_id = $1
       AND (position > $2 OR (position = $2 AND id > $3))
     ORDER BY position ASC, id ASC
     LIMIT $4`,
    [sectionId, cursorPos, cursorId, limit + 1]
  );

  const hasMore = res.rows.length > limit;
  const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
  const last = rows[rows.length - 1];
  const nextCursor =
    hasMore && last ? encodeCursor({ position: last.position, id: last.id }) : null;

  return { items: rows.map(mapTopicRow), nextCursor };
}

export async function getTopicDetail(
  ownerId: string,
  topicId: string
): Promise<{
  topic: TopicDto;
  subject: { id: string; title: string; archivedAt: string | null };
  section: { id: string; title: string };
  note: NoteDto | null;
  resources: ResourceDto[];
  tasks: TaskDto[];
  tags: TagDto[];
  isBookmarked: boolean;
}> {
  const chain = await assertOwnedTopic(ownerId, topicId);

  const [topRes, metaRes, noteRes, resRes, taskRes, tagRes, bmRes] =
    await Promise.all([
      query<TopicRow>(
        `SELECT id, section_id, title, status, priority, review_at, position, created_at, updated_at
         FROM topics WHERE id = $1`,
        [topicId]
      ),
      query<{
        subject_id: string;
        subject_title: string;
        archived_at: Date | null;
        section_id: string;
        section_title: string;
      }>(
        `SELECT sub.id AS subject_id, sub.title AS subject_title, sub.archived_at,
                sec.id AS section_id, sec.title AS section_title
         FROM sections sec
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sec.id = $1`,
        [chain.sectionId]
      ),
      query<{
        topic_id: string;
        content: Record<string, unknown>;
        version: number;
        created_at: Date;
        updated_at: Date;
      }>(
        `SELECT topic_id, content, version, created_at, updated_at
         FROM notes WHERE topic_id = $1`,
        [topicId]
      ),
      query<{
        id: string;
        topic_id: string;
        title: string;
        url: string;
        position: number;
        created_at: Date;
        updated_at: Date;
      }>(
        `SELECT id, topic_id, title, url, position, created_at, updated_at
         FROM resources WHERE topic_id = $1
         ORDER BY position ASC, id ASC`,
        [topicId]
      ),
      query<{
        id: string;
        topic_id: string;
        title: string;
        is_done: boolean;
        position: number;
        created_at: Date;
        updated_at: Date;
      }>(
        `SELECT id, topic_id, title, is_done, position, created_at, updated_at
         FROM topic_tasks WHERE topic_id = $1
         ORDER BY position ASC, id ASC`,
        [topicId]
      ),
      query<{ id: string; name: string; created_at: Date; updated_at: Date }>(
        `SELECT tg.id, tg.name, tg.created_at, tg.updated_at
         FROM topic_tags tt
         JOIN tags tg ON tg.id = tt.tag_id
         WHERE tt.topic_id = $1 AND tg.owner_id = $2
         ORDER BY tg.name ASC`,
        [topicId, ownerId]
      ),
      query<{ exists: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM topic_bookmarks WHERE owner_id = $1 AND topic_id = $2
         ) AS exists`,
        [ownerId, topicId]
      ),
    ]);

  const t = topRes.rows[0];
  const m = metaRes.rows[0];
  const n = noteRes.rows[0];

  return {
    topic: mapTopicRow(t),
    subject: {
      id: m.subject_id,
      title: m.subject_title,
      archivedAt: m.archived_at ? m.archived_at.toISOString() : null,
    },
    section: {
      id: m.section_id,
      title: m.section_title,
    },
    note: n
      ? {
          topicId: n.topic_id,
          content: n.content,
          version: n.version,
          createdAt: n.created_at.toISOString(),
          updatedAt: n.updated_at.toISOString(),
        }
      : null,
    resources: resRes.rows.map((r) => ({
      id: r.id,
      topicId: r.topic_id,
      title: r.title,
      url: r.url,
      position: r.position,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    })),
    tasks: taskRes.rows.map((tk) => ({
      id: tk.id,
      topicId: tk.topic_id,
      title: tk.title,
      isDone: tk.is_done,
      position: tk.position,
      createdAt: tk.created_at.toISOString(),
      updatedAt: tk.updated_at.toISOString(),
    })),
    tags: tagRes.rows.map((tg) => ({
      id: tg.id,
      name: tg.name,
      createdAt: tg.created_at.toISOString(),
      updatedAt: tg.updated_at.toISOString(),
    })),
    isBookmarked: Boolean(bmRes.rows[0]?.exists),
  };
}

export async function createTopic(
  ownerId: string,
  sectionId: string,
  title: string
): Promise<TopicDto> {
  const row = await withTransaction(async (client) => {
    await assertOwnedSection(ownerId, sectionId, {
      client,
      lock: true,
      requireActive: true,
    });

    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM topics WHERE section_id = $1`,
      [sectionId]
    );
    const nextPos = posRes.rows[0]?.next_pos ?? 0;

    const ins = await client.query<TopicRow>(
      `INSERT INTO topics (section_id, title, position)
       VALUES ($1, $2, $3)
       RETURNING id, section_id, title, status, priority, review_at, position, created_at, updated_at`,
      [sectionId, title, nextPos]
    );
    return ins.rows[0];
  });

  return mapTopicRow(row);
}

export async function updateTopic(
  ownerId: string,
  topicId: string,
  input: {
    title?: string;
    status?: TopicStatus;
    priority?: TopicPriority;
    reviewAt?: string | null;
  }
): Promise<TopicDto> {
  await assertOwnedTopic(ownerId, topicId, { requireActive: true });

  const sets: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) {
    sets.push(`title = $${idx++}`);
    params.push(input.title);
  }
  if (input.status !== undefined) {
    sets.push(`status = $${idx++}`);
    params.push(input.status);
  }
  if (input.priority !== undefined) {
    sets.push(`priority = $${idx++}`);
    params.push(input.priority);
  }
  if (input.reviewAt !== undefined) {
    sets.push(`review_at = $${idx++}`);
    params.push(input.reviewAt);
  }

  params.push(topicId);
  const res = await query<TopicRow>(
    `UPDATE topics SET ${sets.join(", ")} WHERE id = $${idx}
     RETURNING id, section_id, title, status, priority, review_at, position, created_at, updated_at`,
    params
  );

  return mapTopicRow(res.rows[0]);
}

export async function deleteTopic(ownerId: string, topicId: string): Promise<void> {
  await assertOwnedTopic(ownerId, topicId, { requireActive: true });
  await query(`DELETE FROM topics WHERE id = $1`, [topicId]);
}

export async function reorderTopics(
  ownerId: string,
  sectionId: string,
  orderedIds: string[]
): Promise<string[]> {
  return withTransaction(async (client) => {
    await assertOwnedSection(ownerId, sectionId, {
      client,
      lock: true,
      requireActive: true,
    });

    const current = await client.query<{ id: string }>(
      `SELECT id FROM topics WHERE section_id = $1`,
      [sectionId]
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
        "The topic list changed. Reload and try again."
      );
    }

    for (let i = 0; i < orderedIds.length; i += 1) {
      await client.query(
        `UPDATE topics SET position = $1 WHERE id = $2 AND section_id = $3`,
        [i, orderedIds[i], sectionId]
      );
    }

    return orderedIds;
  });
}

export async function moveTopic(
  ownerId: string,
  topicId: string,
  targetSectionId: string,
  targetIndex: number
): Promise<TopicDto> {
  const moved = await withTransaction(async (client) => {
    const topicChain = await assertOwnedTopic(ownerId, topicId, {
      client,
      requireActive: true,
    });
    const sourceSectionId = topicChain.sectionId;

    // Lock sections in deterministic UUID order to avoid deadlocks.
    const lockOrder =
      sourceSectionId === targetSectionId
        ? [sourceSectionId]
        : [sourceSectionId, targetSectionId].sort();

    for (const secId of lockOrder) {
      await assertOwnedSection(ownerId, secId, {
        client,
        lock: true,
        requireActive: true,
      });
    }

    const sourceListRes = await client.query<{ id: string }>(
      `SELECT id FROM topics WHERE section_id = $1 ORDER BY position ASC, id ASC`,
      [sourceSectionId]
    );
    const sourceIds = sourceListRes.rows.map((r) => r.id).filter((id) => id !== topicId);

    if (sourceSectionId === targetSectionId) {
      if (targetIndex < 0 || targetIndex > sourceIds.length) {
        throw new ApiError(400, "VALIDATION_ERROR", "targetIndex is out of range.", {
          fields: { targetIndex: "Out of range" },
        });
      }
      sourceIds.splice(targetIndex, 0, topicId);
      for (let i = 0; i < sourceIds.length; i += 1) {
        await client.query(`UPDATE topics SET position = $1 WHERE id = $2`, [
          i,
          sourceIds[i],
        ]);
      }
    } else {
      const targetListRes = await client.query<{ id: string }>(
        `SELECT id FROM topics WHERE section_id = $1 ORDER BY position ASC, id ASC`,
        [targetSectionId]
      );
      const targetIds = targetListRes.rows.map((r) => r.id);
      if (targetIndex < 0 || targetIndex > targetIds.length) {
        throw new ApiError(400, "VALIDATION_ERROR", "targetIndex is out of range.", {
          fields: { targetIndex: "Out of range" },
        });
      }
      targetIds.splice(targetIndex, 0, topicId);

      await client.query(`UPDATE topics SET section_id = $1 WHERE id = $2`, [
        targetSectionId,
        topicId,
      ]);

      for (let i = 0; i < sourceIds.length; i += 1) {
        await client.query(`UPDATE topics SET position = $1 WHERE id = $2`, [
          i,
          sourceIds[i],
        ]);
      }
      for (let i = 0; i < targetIds.length; i += 1) {
        await client.query(`UPDATE topics SET position = $1 WHERE id = $2`, [
          i,
          targetIds[i],
        ]);
      }
    }

    const updated = await client.query<TopicRow>(
      `SELECT id, section_id, title, status, priority, review_at, position, created_at, updated_at
       FROM topics WHERE id = $1`,
      [topicId]
    );
    return updated.rows[0];
  });

  return mapTopicRow(moved);
}

export async function listDueReviews(
  ownerId: string,
  opts: { dueBefore?: string; limit?: number; cursor?: string | null }
): Promise<{ items: TopicSummaryDto[]; nextCursor: string | null }> {
  const limit = opts.limit ?? 20;
  const dueBefore = opts.dueBefore ?? new Date().toISOString();

  let cursorDate: string | null = null;
  let cursorId = "00000000-0000-0000-0000-000000000000";
  if (opts.cursor) {
    const decoded = decodeCursor<{ reviewAt: string; id: string }>(opts.cursor);
    if (typeof decoded.reviewAt !== "string" || typeof decoded.id !== "string") {
      throw new ApiError(400, "VALIDATION_ERROR", "Malformed pagination cursor.");
    }
    cursorDate = decoded.reviewAt;
    cursorId = decoded.id;
  }

  const res = await query<
    TopicRow & {
      subject_id: string;
      subject_title: string;
      subject_archived_at: Date | null;
      section_title: string;
    }
  >(
    `SELECT t.id, t.section_id, t.title, t.status, t.priority, t.review_at,
            t.position, t.created_at, t.updated_at,
            sub.id AS subject_id, sub.title AS subject_title,
            sub.archived_at AS subject_archived_at,
            sec.title AS section_title
     FROM topics t
     JOIN sections sec ON sec.id = t.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE sub.owner_id = $1
       AND sub.archived_at IS NULL
       AND t.review_at IS NOT NULL
       AND t.review_at <= $2::timestamptz
       AND ($3::timestamptz IS NULL OR t.review_at > $3::timestamptz OR (t.review_at = $3::timestamptz AND t.id > $4))
     ORDER BY t.review_at ASC, t.id ASC
     LIMIT $5`,
    [ownerId, dueBefore, cursorDate, cursorId, limit + 1]
  );

  const hasMore = res.rows.length > limit;
  const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
  const items: TopicSummaryDto[] = rows.map((r) => ({
    ...mapTopicRow(r),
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

  const last = rows[rows.length - 1];
  const nextCursor =
    hasMore && last && last.review_at
      ? encodeCursor({ reviewAt: last.review_at.toISOString(), id: last.id })
      : null;

  return { items, nextCursor };
}
