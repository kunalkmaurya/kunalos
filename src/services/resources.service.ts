import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { assertOwnedTopic } from "@/services/ownership";
import type { ResourceDto } from "@/types/domain";

interface ResourceRow {
  id: string;
  topic_id: string;
  title: string;
  url: string;
  position: number;
  created_at: Date;
  updated_at: Date;
}

function mapResourceRow(row: ResourceRow): ResourceDto {
  return {
    id: row.id,
    topicId: row.topic_id,
    title: row.title,
    url: row.url,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

async function assertOwnedResource(
  ownerId: string,
  resourceId: string,
  requireActive = false
): Promise<{ id: string; topicId: string }> {
  const res = await query<{
    id: string;
    topic_id: string;
    archived_at: Date | null;
  }>(
    `SELECT r.id, r.topic_id, sub.archived_at
     FROM resources r
     JOIN topics t ON t.id = r.topic_id
     JOIN sections sec ON sec.id = t.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE r.id = $1 AND sub.owner_id = $2`,
    [resourceId, ownerId]
  );
  const row = res.rows[0];
  if (!row) {
    throw new ApiError(404, "NOT_FOUND", "Resource not found.");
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

export async function listResources(
  ownerId: string,
  topicId: string
): Promise<ResourceDto[]> {
  await assertOwnedTopic(ownerId, topicId);
  const res = await query<ResourceRow>(
    `SELECT id, topic_id, title, url, position, created_at, updated_at
     FROM resources WHERE topic_id = $1
     ORDER BY position ASC, id ASC`,
    [topicId]
  );
  return res.rows.map(mapResourceRow);
}

export async function createResource(
  ownerId: string,
  topicId: string,
  input: { title: string; url: string }
): Promise<ResourceDto> {
  const row = await withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, {
      client,
      lock: true,
      requireActive: true,
    });

    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM resources WHERE topic_id = $1`,
      [topicId]
    );
    const nextPos = posRes.rows[0]?.next_pos ?? 0;

    const ins = await client.query<ResourceRow>(
      `INSERT INTO resources (topic_id, title, url, position)
       VALUES ($1, $2, $3, $4)
       RETURNING id, topic_id, title, url, position, created_at, updated_at`,
      [topicId, input.title, input.url, nextPos]
    );
    return ins.rows[0];
  });

  return mapResourceRow(row);
}

export async function updateResource(
  ownerId: string,
  resourceId: string,
  input: { title?: string; url?: string }
): Promise<ResourceDto> {
  await assertOwnedResource(ownerId, resourceId, true);

  const sets: string[] = [];
  const params: unknown[] = [];
  let idx = 1;
  if (input.title !== undefined) {
    sets.push(`title = $${idx++}`);
    params.push(input.title);
  }
  if (input.url !== undefined) {
    sets.push(`url = $${idx++}`);
    params.push(input.url);
  }
  params.push(resourceId);

  const res = await query<ResourceRow>(
    `UPDATE resources SET ${sets.join(", ")} WHERE id = $${idx}
     RETURNING id, topic_id, title, url, position, created_at, updated_at`,
    params
  );
  return mapResourceRow(res.rows[0]);
}

export async function deleteResource(
  ownerId: string,
  resourceId: string
): Promise<void> {
  await assertOwnedResource(ownerId, resourceId, true);
  await query(`DELETE FROM resources WHERE id = $1`, [resourceId]);
}

export async function reorderResources(
  ownerId: string,
  topicId: string,
  orderedIds: string[]
): Promise<string[]> {
  return withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, {
      client,
      lock: true,
      requireActive: true,
    });

    const current = await client.query<{ id: string }>(
      `SELECT id FROM resources WHERE topic_id = $1`,
      [topicId]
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
        "The resource list changed. Reload and try again."
      );
    }

    for (let i = 0; i < orderedIds.length; i += 1) {
      await client.query(
        `UPDATE resources SET position = $1 WHERE id = $2 AND topic_id = $3`,
        [i, orderedIds[i], topicId]
      );
    }

    return orderedIds;
  });
}
