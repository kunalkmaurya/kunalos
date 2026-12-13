import type { PoolClient } from "pg";
import { query } from "@/db/pool";
import { ApiError } from "@/lib/api-error";

export interface SubjectChain {
  id: string;
  archivedAt: Date | null;
}

export interface SectionChain {
  id: string;
  subjectId: string;
  archivedAt: Date | null;
}

export interface TopicChain {
  id: string;
  sectionId: string;
  subjectId: string;
  archivedAt: Date | null;
}

type Queryable = Pick<PoolClient, "query">;

export async function assertOwnedSubject(
  ownerId: string,
  subjectId: string,
  options?: { client?: Queryable; lock?: boolean; requireActive?: boolean }
): Promise<SubjectChain> {
  const db = options?.client ?? { query };
  const lockClause = options?.lock ? " FOR UPDATE" : "";
  const res = await db.query<{ id: string; archived_at: Date | null }>(
    `SELECT id, archived_at FROM subjects WHERE id = $1 AND owner_id = $2${lockClause}`,
    [subjectId, ownerId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new ApiError(404, "NOT_FOUND", "Subject not found.");
  }
  if (options?.requireActive && row.archived_at) {
    throw new ApiError(
      403,
      "ARCHIVED_READ_ONLY",
      "Archived subjects cannot be modified until restored."
    );
  }
  return { id: row.id, archivedAt: row.archived_at };
}

export async function assertOwnedSection(
  ownerId: string,
  sectionId: string,
  options?: { client?: Queryable; lock?: boolean; requireActive?: boolean }
): Promise<SectionChain> {
  const db = options?.client ?? { query };
  const lockClause = options?.lock ? " FOR UPDATE OF sec" : "";
  const res = await db.query<{
    id: string;
    subject_id: string;
    archived_at: Date | null;
  }>(
    `SELECT sec.id, sec.subject_id, sub.archived_at
     FROM sections sec
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE sec.id = $1 AND sub.owner_id = $2${lockClause}`,
    [sectionId, ownerId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new ApiError(404, "NOT_FOUND", "Section not found.");
  }
  if (options?.requireActive && row.archived_at) {
    throw new ApiError(
      403,
      "ARCHIVED_READ_ONLY",
      "Archived subjects cannot be modified until restored."
    );
  }
  return { id: row.id, subjectId: row.subject_id, archivedAt: row.archived_at };
}

export async function assertOwnedTopic(
  ownerId: string,
  topicId: string,
  options?: { client?: Queryable; lock?: boolean; requireActive?: boolean }
): Promise<TopicChain> {
  const db = options?.client ?? { query };
  const lockClause = options?.lock ? " FOR UPDATE OF top" : "";
  const res = await db.query<{
    id: string;
    section_id: string;
    subject_id: string;
    archived_at: Date | null;
  }>(
    `SELECT top.id, top.section_id, sub.id AS subject_id, sub.archived_at
     FROM topics top
     JOIN sections sec ON sec.id = top.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE top.id = $1 AND sub.owner_id = $2${lockClause}`,
    [topicId, ownerId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new ApiError(404, "NOT_FOUND", "Topic not found.");
  }
  if (options?.requireActive && row.archived_at) {
    throw new ApiError(
      403,
      "ARCHIVED_READ_ONLY",
      "Archived subjects cannot be modified until restored."
    );
  }
  return {
    id: row.id,
    sectionId: row.section_id,
    subjectId: row.subject_id,
    archivedAt: row.archived_at,
  };
}
