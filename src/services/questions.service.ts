import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { assertOwnedTopic } from "@/services/ownership";
import type { QuestionDifficulty, QuestionDto } from "@/types/domain";

interface QuestionRow {
  id: string;
  topic_id: string;
  question: string;
  answer: string;
  difficulty: QuestionDifficulty;
  is_mastered: boolean;
  position: number;
  created_at: Date;
  updated_at: Date;
}

function mapQuestion(row: QuestionRow): QuestionDto {
  return {
    id: row.id,
    topicId: row.topic_id,
    question: row.question,
    answer: row.answer,
    difficulty: row.difficulty,
    isMastered: row.is_mastered,
    position: row.position,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

async function assertOwnedQuestion(
  ownerId: string,
  questionId: string,
  requireActive = false
): Promise<string> {
  const res = await query<{ id: string; archived_at: Date | null }>(
    `SELECT q.id, sub.archived_at
     FROM topic_questions q
     JOIN topics t ON t.id = q.topic_id
     JOIN sections sec ON sec.id = t.section_id
     JOIN subjects sub ON sub.id = sec.subject_id
     WHERE q.id = $1 AND sub.owner_id = $2`,
    [questionId, ownerId]
  );
  const row = res.rows[0];
  if (!row) throw new ApiError(404, "NOT_FOUND", "Question not found.");
  if (requireActive && row.archived_at) {
    throw new ApiError(403, "ARCHIVED_READ_ONLY", "Archived subjects cannot be modified until restored.");
  }
  return row.id;
}

export async function listQuestions(ownerId: string, topicId: string): Promise<QuestionDto[]> {
  await assertOwnedTopic(ownerId, topicId);
  const res = await query<QuestionRow>(
    `SELECT id, topic_id, question, answer, difficulty, is_mastered, position, created_at, updated_at
     FROM topic_questions WHERE topic_id = $1 ORDER BY position ASC, id ASC`,
    [topicId]
  );
  return res.rows.map(mapQuestion);
}

export async function createQuestion(
  ownerId: string,
  topicId: string,
  input: { question: string; answer?: string; difficulty?: QuestionDifficulty }
): Promise<QuestionDto> {
  const row = await withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, { client, lock: true, requireActive: true });
    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos FROM topic_questions WHERE topic_id = $1`,
      [topicId]
    );
    const ins = await client.query<QuestionRow>(
      `INSERT INTO topic_questions (topic_id, question, answer, difficulty, position)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, topic_id, question, answer, difficulty, is_mastered, position, created_at, updated_at`,
      [topicId, input.question, input.answer ?? "", input.difficulty ?? "medium", posRes.rows[0]?.next_pos ?? 0]
    );
    return ins.rows[0];
  });
  return mapQuestion(row);
}

export async function updateQuestion(
  ownerId: string,
  questionId: string,
  input: { question?: string; answer?: string; difficulty?: QuestionDifficulty; isMastered?: boolean }
): Promise<QuestionDto> {
  await assertOwnedQuestion(ownerId, questionId, true);
  const sets: string[] = [];
  const params: unknown[] = [];
  let idx = 1;
  if (input.question !== undefined) { sets.push(`question = $${idx++}`); params.push(input.question); }
  if (input.answer !== undefined) { sets.push(`answer = $${idx++}`); params.push(input.answer); }
  if (input.difficulty !== undefined) { sets.push(`difficulty = $${idx++}`); params.push(input.difficulty); }
  if (input.isMastered !== undefined) { sets.push(`is_mastered = $${idx++}`); params.push(input.isMastered); }
  params.push(questionId);
  const res = await query<QuestionRow>(
    `UPDATE topic_questions SET ${sets.join(", ")} WHERE id = $${idx}
     RETURNING id, topic_id, question, answer, difficulty, is_mastered, position, created_at, updated_at`,
    params
  );
  return mapQuestion(res.rows[0]);
}

export async function deleteQuestion(ownerId: string, questionId: string): Promise<void> {
  await assertOwnedQuestion(ownerId, questionId, true);
  await query(`DELETE FROM topic_questions WHERE id = $1`, [questionId]);
}
