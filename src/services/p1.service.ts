import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { assertOwnedSubject, assertOwnedTopic } from "@/services/ownership";
import type { TagDto, TaskDto } from "@/types/domain";

interface TaskRow {
  id: string;
  topic_id: string;
  title: string;
  is_done: boolean;
  position: number;
  created_at: Date;
  updated_at: Date;
}

function mapTaskRow(row: TaskRow): TaskDto {
  return {
    id: row.id,
    topicId: row.topic_id,
    title: row.title,
    isDone: row.is_done,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

async function assertOwnedTask(
  ownerId: string,
  taskId: string,
  requireActive = false
): Promise<{ id: string; topicId: string }> {
  const res = await query<{
    id: string;
    topic_id: string;
    archived_at: Date | null;
  }>(
    `SELECT tk.id, tk.topic_id, sub.archived_at
     FROM topic_tasks tk
     JOIN topics t ON t.id = tk.topic_id
     JOIN sections sec ON sec.id = t.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE tk.id = $1 AND sub.owner_id = $2`,
    [taskId, ownerId]
  );
  const row = res.rows[0];
  if (!row) {
    throw new ApiError(404, "NOT_FOUND", "Task not found.");
  }
  if (requireActive && row.archived_at) {
    throw new ApiError(
      403,
      "ARCHIVED_READ_ONLY",
      "Archived subjects cannot be modified until restored."
    );
  }
  return { id: row.id, topicId: row.topic_id };
}

export async function listTasks(
  ownerId: string,
  topicId: string
): Promise<TaskDto[]> {
  await assertOwnedTopic(ownerId, topicId);
  const res = await query<TaskRow>(
    `SELECT id, topic_id, title, is_done, position, created_at, updated_at
     FROM topic_tasks WHERE topic_id = $1
     ORDER BY position ASC, id ASC`,
    [topicId]
  );
  return res.rows.map(mapTaskRow);
}

export async function createTask(
  ownerId: string,
  topicId: string,
  title: string
): Promise<TaskDto> {
  const row = await withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, {
      client,
      lock: true,
      requireActive: true,
    });
    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM topic_tasks WHERE topic_id = $1`,
      [topicId]
    );
    const nextPos = posRes.rows[0]?.next_pos ?? 0;
    const ins = await client.query<TaskRow>(
      `INSERT INTO topic_tasks (topic_id, title, position)
       VALUES ($1, $2, $3)
       RETURNING id, topic_id, title, is_done, position, created_at, updated_at`,
      [topicId, title, nextPos]
    );
    return ins.rows[0];
  });
  return mapTaskRow(row);
}

export async function updateTask(
  ownerId: string,
  taskId: string,
  input: { title?: string; isDone?: boolean }
): Promise<TaskDto> {
  await assertOwnedTask(ownerId, taskId, true);
  const sets: string[] = [];
  const params: unknown[] = [];
  let idx = 1;

  if (input.title !== undefined) {
    sets.push(`title = $${idx++}`);
    params.push(input.title);
  }
  if (input.isDone !== undefined) {
    sets.push(`is_done = $${idx++}`);
    params.push(input.isDone);
  }
  params.push(taskId);

  const res = await query<TaskRow>(
    `UPDATE topic_tasks SET ${sets.join(", ")} WHERE id = $${idx}
     RETURNING id, topic_id, title, is_done, position, created_at, updated_at`,
    params
  );
  return mapTaskRow(res.rows[0]);
}

export async function deleteTask(ownerId: string, taskId: string): Promise<void> {
  await assertOwnedTask(ownerId, taskId, true);
  await query(`DELETE FROM topic_tasks WHERE id = $1`, [taskId]);
}

export async function listTags(ownerId: string): Promise<TagDto[]> {
  const res = await query<{
    id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `SELECT id, name, created_at, updated_at
     FROM tags WHERE owner_id = $1
     ORDER BY lower(name) ASC, id ASC`,
    [ownerId]
  );
  return res.rows.map((r) => ({
    id: r.id,
    name: r.name,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function createTag(ownerId: string, name: string): Promise<TagDto> {
  const trimmed = name.trim();
  const existing = await query<{
    id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `SELECT id, name, created_at, updated_at
     FROM tags WHERE owner_id = $1 AND normalized_name = lower($2)`,
    [ownerId, trimmed]
  );
  if (existing.rows[0]) {
    throw new ApiError(409, "CONFLICT", "A tag with this name already exists.", {
      fields: { name: "Already exists" },
    });
  }
  const ins = await query<{
    id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `INSERT INTO tags (owner_id, name) VALUES ($1, $2)
     RETURNING id, name, created_at, updated_at`,
    [ownerId, trimmed]
  );
  const r = ins.rows[0];
  return {
    id: r.id,
    name: r.name,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function updateTag(
  ownerId: string,
  tagId: string,
  name: string
): Promise<TagDto> {
  const trimmed = name.trim();
  const dup = await query<{ id: string }>(
    `SELECT id FROM tags
     WHERE owner_id = $1 AND normalized_name = lower($2) AND id <> $3`,
    [ownerId, trimmed, tagId]
  );
  if (dup.rows[0]) {
    throw new ApiError(409, "CONFLICT", "A tag with this name already exists.", {
      fields: { name: "Already exists" },
    });
  }
  const res = await query<{
    id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `UPDATE tags SET name = $1 WHERE id = $2 AND owner_id = $3
     RETURNING id, name, created_at, updated_at`,
    [trimmed, tagId, ownerId]
  );
  if (!res.rows[0]) {
    throw new ApiError(404, "NOT_FOUND", "Tag not found.");
  }
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function deleteTag(ownerId: string, tagId: string): Promise<void> {
  const res = await query(`DELETE FROM tags WHERE id = $1 AND owner_id = $2`, [
    tagId,
    ownerId,
  ]);
  if (res.rowCount === 0) {
    throw new ApiError(404, "NOT_FOUND", "Tag not found.");
  }
}

export async function setTopicTags(
  ownerId: string,
  topicId: string,
  tagIds: string[]
): Promise<TagDto[]> {
  const uniqueTagIds = [...new Set(tagIds)];
  return withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, {
      client,
      lock: true,
      requireActive: true,
    });

    if (uniqueTagIds.length > 0) {
      const owned = await client.query<{ id: string }>(
        `SELECT id FROM tags WHERE owner_id = $1 AND id = ANY($2::uuid[])`,
        [ownerId, uniqueTagIds]
      );
      if (owned.rows.length !== uniqueTagIds.length) {
        throw new ApiError(404, "NOT_FOUND", "One or more tags were not found.");
      }
    }

    await client.query(`DELETE FROM topic_tags WHERE topic_id = $1`, [topicId]);
    for (const tagId of uniqueTagIds) {
      await client.query(
        `INSERT INTO topic_tags (topic_id, tag_id) VALUES ($1, $2)`,
        [topicId, tagId]
      );
    }

    const res = await client.query<{
      id: string;
      name: string;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT tg.id, tg.name, tg.created_at, tg.updated_at
       FROM topic_tags tt
       JOIN tags tg ON tg.id = tt.tag_id
       WHERE tt.topic_id = $1
       ORDER BY lower(tg.name) ASC`,
      [topicId]
    );
    return res.rows.map((r) => ({
      id: r.id,
      name: r.name,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    }));
  });
}

export async function setSubjectBookmark(
  ownerId: string,
  subjectId: string,
  bookmarked: boolean
): Promise<{ subjectId: string; bookmarked: boolean }> {
  await assertOwnedSubject(ownerId, subjectId);
  if (bookmarked) {
    await query(
      `INSERT INTO subject_bookmarks (owner_id, subject_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [ownerId, subjectId]
    );
  } else {
    await query(
      `DELETE FROM subject_bookmarks WHERE owner_id = $1 AND subject_id = $2`,
      [ownerId, subjectId]
    );
  }
  return { subjectId, bookmarked };
}

export async function setTopicBookmark(
  ownerId: string,
  topicId: string,
  bookmarked: boolean
): Promise<{ topicId: string; bookmarked: boolean }> {
  await assertOwnedTopic(ownerId, topicId);
  if (bookmarked) {
    await query(
      `INSERT INTO topic_bookmarks (owner_id, topic_id)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [ownerId, topicId]
    );
  } else {
    await query(
      `DELETE FROM topic_bookmarks WHERE owner_id = $1 AND topic_id = $2`,
      [ownerId, topicId]
    );
  }
  return { topicId, bookmarked };
}

export async function listBookmarks(ownerId: string): Promise<{
  subjects: Array<{ id: string; title: string; archivedAt: string | null }>;
  topics: Array<{
    id: string;
    title: string;
    subjectId: string;
    subjectTitle: string;
  }>;
}> {
  const [subRes, topRes] = await Promise.all([
    query<{ id: string; title: string; archived_at: Date | null }>(
      `SELECT sub.id, sub.title, sub.archived_at
       FROM subject_bookmarks sb
       JOIN subjects sub ON sub.id = sb.subject_id
       WHERE sb.owner_id = $1
       ORDER BY sb.created_at DESC`,
      [ownerId]
    ),
    query<{
      id: string;
      title: string;
      subject_id: string;
      subject_title: string;
    }>(
      `SELECT t.id, t.title, sub.id AS subject_id, sub.title AS subject_title
       FROM topic_bookmarks tb
       JOIN topics t ON t.id = tb.topic_id
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects sub ON sub.id = sec.subject_id
       WHERE tb.owner_id = $1
       ORDER BY tb.created_at DESC`,
      [ownerId]
    ),
  ]);

  return {
    subjects: subRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      archivedAt: r.archived_at ? r.archived_at.toISOString() : null,
    })),
    topics: topRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      subjectId: r.subject_id,
      subjectTitle: r.subject_title,
    })),
  };
}
