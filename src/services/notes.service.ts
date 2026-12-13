import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { validateAndExtractNote } from "@/lib/note-doc";
import { assertOwnedTopic } from "@/services/ownership";
import type { NoteDto } from "@/types/domain";

interface NoteRow {
  topic_id: string;
  content: Record<string, unknown>;
  version: number;
  created_at: Date;
  updated_at: Date;
}

function mapNoteRow(row: NoteRow): NoteDto {
  return {
    topicId: row.topic_id,
    content: row.content,
    version: row.version,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function getNote(
  ownerId: string,
  topicId: string
): Promise<NoteDto | null> {
  await assertOwnedTopic(ownerId, topicId);
  const res = await query<NoteRow>(
    `SELECT topic_id, content, version, created_at, updated_at
     FROM notes WHERE topic_id = $1`,
    [topicId]
  );
  return res.rows[0] ? mapNoteRow(res.rows[0]) : null;
}

export async function saveNote(
  ownerId: string,
  topicId: string,
  expectedVersion: number | null,
  rawContent: unknown
): Promise<NoteDto> {
  const { content, plainText } = validateAndExtractNote(rawContent);

  return withTransaction(async (client) => {
    await assertOwnedTopic(ownerId, topicId, {
      client,
      lock: true,
      requireActive: true,
    });

    const existing = await client.query<{
      version: number;
      updated_at: Date;
    }>(`SELECT version, updated_at FROM notes WHERE topic_id = $1 FOR UPDATE`, [
      topicId,
    ]);

    const current = existing.rows[0];

    if (expectedVersion === null) {
      if (current) {
        throw new ApiError(
          409,
          "VERSION_CONFLICT",
          "A newer note version already exists on the server.",
          {
            details: {
              version: current.version,
              updatedAt: current.updated_at.toISOString(),
            },
          }
        );
      }

      const ins = await client.query<NoteRow>(
        `INSERT INTO notes (topic_id, content, plain_text, version)
         VALUES ($1, $2::jsonb, $3, 1)
         RETURNING topic_id, content, version, created_at, updated_at`,
        [topicId, JSON.stringify(content), plainText]
      );
      return mapNoteRow(ins.rows[0]);
    }

    if (!current || current.version !== expectedVersion) {
      throw new ApiError(
        409,
        "VERSION_CONFLICT",
        "Note was modified elsewhere. Review the server version before saving.",
        {
          details: current
            ? {
                version: current.version,
                updatedAt: current.updated_at.toISOString(),
              }
            : { version: 0, updatedAt: null },
        }
      );
    }

    const upd = await client.query<NoteRow>(
      `UPDATE notes
       SET content = $2::jsonb, plain_text = $3, version = version + 1
       WHERE topic_id = $1 AND version = $4
       RETURNING topic_id, content, version, created_at, updated_at`,
      [topicId, JSON.stringify(content), plainText, expectedVersion]
    );

    if (!upd.rows[0]) {
      throw new ApiError(
        409,
        "VERSION_CONFLICT",
        "Note was modified concurrently."
      );
    }

    return mapNoteRow(upd.rows[0]);
  });
}
