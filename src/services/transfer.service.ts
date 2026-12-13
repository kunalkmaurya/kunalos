import { z } from "zod";
import { query, withTransaction } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import { validateAndExtractNote } from "@/lib/note-doc";
import {
  httpUrlSchema,
  topicPrioritySchema,
  topicStatusSchema,
} from "@/lib/validation";

export const EXPORT_SCHEMA_VERSION = 1;

const importResourceSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    url: httpUrlSchema,
  })
  .strict();

const importTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(240),
    isDone: z.boolean().default(false),
  })
  .strict();

const importTopicSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    status: topicStatusSchema.default("not_started"),
    priority: topicPrioritySchema.default("normal"),
    reviewAt: z.string().datetime().nullable().optional(),
    isBookmarked: z.boolean().optional(),
    tagNames: z.array(z.string().trim().min(1).max(48)).max(50).optional(),
    note: z
      .object({
        content: z.record(z.string(), z.unknown()),
      })
      .strict()
      .nullable()
      .optional(),
    resources: z.array(importResourceSchema).max(200).default([]),
    tasks: z.array(importTaskSchema).max(200).default([]),
  })
  .strict();

const importSectionSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    topics: z.array(importTopicSchema).max(500).default([]),
  })
  .strict();

const importSubjectSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    description: z.string().max(2000).nullable().optional(),
    goal: z.string().max(500).nullable().optional(),
    targetDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    archivedAt: z.string().datetime().nullable().optional(),
    isBookmarked: z.boolean().optional(),
    sections: z.array(importSectionSchema).max(200).default([]),
  })
  .strict();

export const importBundleSchema = z
  .object({
    schemaVersion: z.literal(EXPORT_SCHEMA_VERSION),
    exportedAt: z.string().optional(),
    tags: z.array(z.string().trim().min(1).max(48)).max(500).optional(),
    subjects: z.array(importSubjectSchema).max(100),
  })
  .strict();

export type ExportBundle = z.infer<typeof importBundleSchema>;

export interface ImportCounts {
  subjects: number;
  sections: number;
  topics: number;
  notes: number;
  resources: number;
  tasks: number;
  tags: number;
}

export function validateAndCountImport(raw: unknown): {
  bundle: ExportBundle;
  counts: ImportCounts;
} {
  const parsed = importBundleSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Import file does not match the versioned Learning Tracker export schema."
    );
  }

  const bundle = parsed.data;
  let sections = 0;
  let topics = 0;
  let notes = 0;
  let resources = 0;
  let tasks = 0;
  const tagSet = new Set<string>(
    (bundle.tags ?? []).map((t) => t.trim().toLowerCase())
  );

  for (const sub of bundle.subjects) {
    sections += sub.sections.length;
    if (sections > 1000) {
      throw new ApiError(
        413,
        "PAYLOAD_TOO_LARGE",
        "Import exceeds the 1,000 section limit."
      );
    }
    for (const sec of sub.sections) {
      topics += sec.topics.length;
      if (topics > 5000) {
        throw new ApiError(
          413,
          "PAYLOAD_TOO_LARGE",
          "Import exceeds the 5,000 topic limit."
        );
      }
      for (const top of sec.topics) {
        if (top.note) {
          validateAndExtractNote(top.note.content);
          notes += 1;
        }
        resources += top.resources.length;
        tasks += top.tasks.length;
        for (const tg of top.tagNames ?? []) {
          tagSet.add(tg.trim().toLowerCase());
        }
      }
    }
  }

  return {
    bundle,
    counts: {
      subjects: bundle.subjects.length,
      sections,
      topics,
      notes,
      resources,
      tasks,
      tags: tagSet.size,
    },
  };
}

export async function exportUserData(ownerId: string): Promise<ExportBundle> {
  const [tagsRes, subRes, secRes, topRes, noteRes, resRes, taskRes, ttRes, sbRes, tbRes] =
    await Promise.all([
      query<{ name: string }>(
        `SELECT name FROM tags WHERE owner_id = $1 ORDER BY lower(name) ASC`,
        [ownerId]
      ),
      query<{
        id: string;
        title: string;
        description: string | null;
        goal: string | null;
        target_date: Date | string | null;
        archived_at: Date | null;
      }>(
        `SELECT id, title, description, goal, target_date, archived_at
         FROM subjects WHERE owner_id = $1
         ORDER BY archived_at NULLS FIRST, position ASC, id ASC`,
        [ownerId]
      ),
      query<{ id: string; subject_id: string; title: string }>(
        `SELECT sec.id, sec.subject_id, sec.title
         FROM sections sec
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sub.owner_id = $1
         ORDER BY sec.position ASC, sec.id ASC`,
        [ownerId]
      ),
      query<{
        id: string;
        section_id: string;
        title: string;
        status: "not_started" | "learning" | "reviewing" | "completed";
        priority: "low" | "normal" | "high";
        review_at: Date | null;
      }>(
        `SELECT t.id, t.section_id, t.title, t.status, t.priority, t.review_at
         FROM topics t
         JOIN sections sec ON sec.id = t.section_id
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sub.owner_id = $1
         ORDER BY t.position ASC, t.id ASC`,
        [ownerId]
      ),
      query<{ topic_id: string; content: Record<string, unknown> }>(
        `SELECT n.topic_id, n.content
         FROM notes n
         JOIN topics t ON t.id = n.topic_id
         JOIN sections sec ON sec.id = t.section_id
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sub.owner_id = $1`,
        [ownerId]
      ),
      query<{ topic_id: string; title: string; url: string }>(
        `SELECT r.topic_id, r.title, r.url
         FROM resources r
         JOIN topics t ON t.id = r.topic_id
         JOIN sections sec ON sec.id = t.section_id
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sub.owner_id = $1
         ORDER BY r.position ASC, r.id ASC`,
        [ownerId]
      ),
      query<{ topic_id: string; title: string; is_done: boolean }>(
        `SELECT tk.topic_id, tk.title, tk.is_done
         FROM topic_tasks tk
         JOIN topics t ON t.id = tk.topic_id
         JOIN sections sec ON sec.id = t.section_id
         JOIN subjects sub ON sub.id = sec.subject_id
         WHERE sub.owner_id = $1
         ORDER BY tk.position ASC, tk.id ASC`,
        [ownerId]
      ),
      query<{ topic_id: string; name: string }>(
        `SELECT tt.topic_id, tg.name
         FROM topic_tags tt
         JOIN tags tg ON tg.id = tt.tag_id
         WHERE tg.owner_id = $1
         ORDER BY lower(tg.name) ASC`,
        [ownerId]
      ),
      query<{ subject_id: string }>(
        `SELECT subject_id FROM subject_bookmarks WHERE owner_id = $1`,
        [ownerId]
      ),
      query<{ topic_id: string }>(
        `SELECT topic_id FROM topic_bookmarks WHERE owner_id = $1`,
        [ownerId]
      ),
    ]);

  const noteMap = new Map(noteRes.rows.map((r) => [r.topic_id, r.content]));
  const subBookmarks = new Set(sbRes.rows.map((r) => r.subject_id));
  const topBookmarks = new Set(tbRes.rows.map((r) => r.topic_id));

  const resMap = new Map<string, Array<{ title: string; url: string }>>();
  for (const r of resRes.rows) {
    const arr = resMap.get(r.topic_id) ?? [];
    arr.push({ title: r.title, url: r.url });
    resMap.set(r.topic_id, arr);
  }

  const taskMap = new Map<string, Array<{ title: string; isDone: boolean }>>();
  for (const tk of taskRes.rows) {
    const arr = taskMap.get(tk.topic_id) ?? [];
    arr.push({ title: tk.title, isDone: tk.is_done });
    taskMap.set(tk.topic_id, arr);
  }

  const tagMap = new Map<string, string[]>();
  for (const tg of ttRes.rows) {
    const arr = tagMap.get(tg.topic_id) ?? [];
    arr.push(tg.name);
    tagMap.set(tg.topic_id, arr);
  }

  const topicsBySec = new Map<string, ExportBundle["subjects"][number]["sections"][number]["topics"]>();
  for (const t of topRes.rows) {
    const arr = topicsBySec.get(t.section_id) ?? [];
    const noteContent = noteMap.get(t.id);
    arr.push({
      title: t.title,
      status: t.status,
      priority: t.priority,
      reviewAt: t.review_at ? t.review_at.toISOString() : null,
      isBookmarked: topBookmarks.has(t.id),
      tagNames: tagMap.get(t.id) ?? [],
      note: noteContent ? { content: noteContent } : null,
      resources: resMap.get(t.id) ?? [],
      tasks: taskMap.get(t.id) ?? [],
    });
    topicsBySec.set(t.section_id, arr);
  }

  const sectionsBySub = new Map<string, ExportBundle["subjects"][number]["sections"]>();
  for (const sec of secRes.rows) {
    const arr = sectionsBySub.get(sec.subject_id) ?? [];
    arr.push({
      title: sec.title,
      topics: topicsBySec.get(sec.id) ?? [],
    });
    sectionsBySub.set(sec.subject_id, arr);
  }

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tags: tagsRes.rows.map((r) => r.name),
    subjects: subRes.rows.map((sub) => ({
      title: sub.title,
      description: sub.description,
      goal: sub.goal,
      targetDate: sub.target_date
        ? typeof sub.target_date === "string"
          ? sub.target_date.slice(0, 10)
          : sub.target_date.toISOString().slice(0, 10)
        : null,
      archivedAt: sub.archived_at ? sub.archived_at.toISOString() : null,
      isBookmarked: subBookmarks.has(sub.id),
      sections: sectionsBySub.get(sub.id) ?? [],
    })),
  };
}

export async function applyImport(
  ownerId: string,
  raw: unknown,
  mode: "merge" | "replace"
): Promise<ImportCounts> {
  const { bundle, counts } = validateAndCountImport(raw);

  await withTransaction(async (client) => {
    await client.query(`SELECT id FROM app_users WHERE id = $1 FOR UPDATE`, [
      ownerId,
    ]);

    if (mode === "replace") {
      await client.query(`DELETE FROM subjects WHERE owner_id = $1`, [ownerId]);
      await client.query(`DELETE FROM tags WHERE owner_id = $1`, [ownerId]);
    }

    const tagIdByNorm = new Map<string, string>();
    const existingTags = await client.query<{ id: string; normalized_name: string }>(
      `SELECT id, normalized_name FROM tags WHERE owner_id = $1`,
      [ownerId]
    );
    for (const row of existingTags.rows) {
      tagIdByNorm.set(row.normalized_name, row.id);
    }

    const ensureTag = async (name: string): Promise<string> => {
      const norm = name.trim().toLowerCase();
      const found = tagIdByNorm.get(norm);
      if (found) return found;
      const ins = await client.query<{ id: string }>(
        `INSERT INTO tags (owner_id, name) VALUES ($1, $2) RETURNING id`,
        [ownerId, name.trim()]
      );
      tagIdByNorm.set(norm, ins.rows[0].id);
      return ins.rows[0].id;
    };

    for (const tagName of bundle.tags ?? []) {
      await ensureTag(tagName);
    }

    const posRes = await client.query<{ next_pos: number }>(
      `SELECT COALESCE(MAX(position) + 1, 0)::int AS next_pos
       FROM subjects WHERE owner_id = $1 AND archived_at IS NULL`,
      [ownerId]
    );
    let nextSubjectPos = posRes.rows[0]?.next_pos ?? 0;

    for (const sub of bundle.subjects) {
      const subIns = await client.query<{ id: string }>(
        `INSERT INTO subjects (owner_id, title, description, goal, target_date, position, archived_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          ownerId,
          sub.title,
          sub.description ?? null,
          sub.goal ?? null,
          sub.targetDate ?? null,
          nextSubjectPos++,
          sub.archivedAt ?? null,
        ]
      );
      const subjectId = subIns.rows[0].id;

      if (sub.isBookmarked) {
        await client.query(
          `INSERT INTO subject_bookmarks (owner_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [ownerId, subjectId]
        );
      }

      for (let secIdx = 0; secIdx < sub.sections.length; secIdx += 1) {
        const sec = sub.sections[secIdx];
        const secIns = await client.query<{ id: string }>(
          `INSERT INTO sections (subject_id, title, position) VALUES ($1, $2, $3) RETURNING id`,
          [subjectId, sec.title, secIdx]
        );
        const sectionId = secIns.rows[0].id;

        for (let topIdx = 0; topIdx < sec.topics.length; topIdx += 1) {
          const top = sec.topics[topIdx];
          const topIns = await client.query<{ id: string }>(
            `INSERT INTO topics (section_id, title, status, priority, review_at, position)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [
              sectionId,
              top.title,
              top.status,
              top.priority,
              top.reviewAt ?? null,
              topIdx,
            ]
          );
          const topicId = topIns.rows[0].id;

          if (top.isBookmarked) {
            await client.query(
              `INSERT INTO topic_bookmarks (owner_id, topic_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
              [ownerId, topicId]
            );
          }

          if (top.note) {
            const { content, plainText } = validateAndExtractNote(top.note.content);
            await client.query(
              `INSERT INTO notes (topic_id, content, plain_text, version)
               VALUES ($1, $2::jsonb, $3, 1)`,
              [topicId, JSON.stringify(content), plainText]
            );
          }

          for (let rIdx = 0; rIdx < top.resources.length; rIdx += 1) {
            const r = top.resources[rIdx];
            await client.query(
              `INSERT INTO resources (topic_id, title, url, position) VALUES ($1, $2, $3, $4)`,
              [topicId, r.title, r.url, rIdx]
            );
          }

          for (let tkIdx = 0; tkIdx < top.tasks.length; tkIdx += 1) {
            const tk = top.tasks[tkIdx];
            await client.query(
              `INSERT INTO topic_tasks (topic_id, title, is_done, position) VALUES ($1, $2, $3, $4)`,
              [topicId, tk.title, tk.isDone, tkIdx]
            );
          }

          for (const tagName of top.tagNames ?? []) {
            const tagId = await ensureTag(tagName);
            await client.query(
              `INSERT INTO topic_tags (topic_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
              [topicId, tagId]
            );
          }
        }
      }
    }
  });

  return counts;
}
