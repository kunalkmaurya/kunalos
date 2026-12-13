import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { computeProgress } from "@/lib/progress";
import { assertOwnedSection, assertOwnedSubject } from "@/services/ownership";
import type { SectionDto } from "@/types/domain";

interface SectionRow {
  id: string;
  subject_id: string;
  title: string;
  position: number;
  created_at: Date;
  updated_at: Date;
  completed_count: string;
  total_count: string;
}

function mapSectionRow(row: SectionRow): SectionDto {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    position: row.position,
    progress: computeProgress(
      Number(row.completed_count),
      Number(row.total_count)
    ),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listSections(
  ownerId: string,
  subjectId: string
): Promise<SectionDto[]> {
  await assertOwnedSubject(ownerId, subjectId);

  const res = await query<SectionRow>(
    `SELECT sec.id, sec.subject_id, sec.title, sec.position,
            sec.created_at, sec.updated_at,
            COUNT(t.id) FILTER (WHERE t.status = 'completed')::text AS completed_count,
            COUNT(t.id)::text AS total_count
     FROM sections sec
     LEFT JOIN topics t ON t.section_id = sec.id
     WHERE sec.subject_id = $1
     GROUP BY sec.id
     ORDER BY sec.position ASC, sec.id ASC`,
    [subjectId]
  );

  return res.rows.map(mapSectionRow);
}

export async function getSectionById(
  ownerId: string,
  sectionId: string
): Promise<SectionDto> {
  await assertOwnedSection(ownerId, sectionId);
  const res = await query<SectionRow>(
    `SELECT sec.id, sec.subject_id, sec.title, sec.position,
            sec.created_at, sec.updated_at,
            COUNT(t.id) FILTER (WHERE t.status = 'completed')::text AS completed_count,
            COUNT(t.id)::text AS total_count
     FROM sections sec
     LEFT JOIN topics t ON t.section_id = sec.id
     WHERE sec.id = $1
     GROUP BY sec.id`,
    [sectionId]
  );
  if (!res.rows[0]) {
    throw new ApiError(404, "NOT_FOUND", "Section not found.");
  }
  return mapSectionRow(res.rows[0]);
}

export async function createSection(
  ownerId: string,
  subjectId: string,
  title: string
): Promise<SectionDto> {
  const createdId = await withTransaction(async (client) => {
    await assertOwnedSubject(ownerId, subjectId, {
      client,
      lock: true,
      requireActive: true,
    });

    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM sections
       WHERE subject_id = $1`,
      [subjectId]
    );
    const nextPos = posRes.rows[0]?.next_pos ?? 0;

    const ins = await client.query<{ id: string }>(
      `INSERT INTO sections (subject_id, title, position)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [subjectId, title, nextPos]
    );
    return ins.rows[0].id;
  });

  return getSectionById(ownerId, createdId);
}

export async function updateSection(
  ownerId: string,
  sectionId: string,
  title: string
): Promise<SectionDto> {
  await assertOwnedSection(ownerId, sectionId, { requireActive: true });
  await query(`UPDATE sections SET title = $1 WHERE id = $2`, [title, sectionId]);
  return getSectionById(ownerId, sectionId);
}

export async function deleteSection(
  ownerId: string,
  sectionId: string
): Promise<void> {
  await assertOwnedSection(ownerId, sectionId, { requireActive: true });
  await query(`DELETE FROM sections WHERE id = $1`, [sectionId]);
}

export async function reorderSections(
  ownerId: string,
  subjectId: string,
  orderedIds: string[]
): Promise<string[]> {
  return withTransaction(async (client) => {
    await assertOwnedSubject(ownerId, subjectId, {
      client,
      lock: true,
      requireActive: true,
    });

    const current = await client.query<{ id: string }>(
      `SELECT id FROM sections WHERE subject_id = $1`,
      [subjectId]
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
        "The section list changed. Reload and try again."
      );
    }

    for (let i = 0; i < orderedIds.length; i += 1) {
      await client.query(
        `UPDATE sections SET position = $1 WHERE id = $2 AND subject_id = $3`,
        [i, orderedIds[i], subjectId]
      );
    }

    return orderedIds;
  });
}
