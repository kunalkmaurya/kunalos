import { query } from "@/db/pool";
import { listSubjects } from "@/services/subjects.service";
import type { SubjectDto, TopicStatus } from "@/types/domain";

export interface ContentTopicItem {
  id: string;
  title: string;
  status: TopicStatus;
  subjectId: string;
  subjectTitle: string;
  sectionTitle: string;
  hasNote: boolean;
  noteExcerpt: string | null;
  updatedAt: string;
}

export interface ContentReferenceItem {
  id: string;
  title: string;
  url: string;
  topicId: string;
  topicTitle: string;
  subjectTitle: string;
  createdAt: string;
}

export interface ContentDashboardData {
  metrics: {
    totalTopics: number;
    withNotes: number;
    inPipeline: number;
    published: number;
    totalResources: number;
  };
  topics: ContentTopicItem[];
  references: ContentReferenceItem[];
  subjects: SubjectDto[];
}

interface TopicQueryRow {
  id: string;
  title: string;
  status: TopicStatus;
  subject_id: string;
  subject_title: string;
  section_title: string;
  plain_text: string | null;
  updated_at: Date;
}

interface ResourceQueryRow {
  id: string;
  title: string;
  url: string;
  topic_id: string;
  topic_title: string;
  subject_title: string;
  created_at: Date;
}

interface MetricsRow {
  total_topics: string;
  with_notes: string;
  in_pipeline: string;
  published: string;
  total_resources: string;
}

function toExcerpt(plainText: string | null): string | null {
  if (!plainText) return null;
  const plain = plainText.replace(/\s+/g, " ").trim();
  if (!plain) return null;
  return plain.length > 120 ? `${plain.slice(0, 117)}...` : plain;
}

export async function getContentDashboard(ownerId: string): Promise<ContentDashboardData> {
  const [metricsRes, topicsRes, refsRes, subjectsRes] = await Promise.all([
    query<MetricsRow>(
      `SELECT
         COUNT(DISTINCT t.id)::text AS total_topics,
         COUNT(DISTINCT n.topic_id) FILTER (WHERE length(trim(coalesce(n.plain_text, ''))) > 0)::text AS with_notes,
         COUNT(DISTINCT t.id) FILTER (WHERE t.status IN ('learning', 'reviewing'))::text AS in_pipeline,
         COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'completed')::text AS published,
         COUNT(DISTINCT r.id)::text AS total_resources
       FROM subjects s
       LEFT JOIN sections sec ON sec.subject_id = s.id
       LEFT JOIN topics t ON t.section_id = sec.id
       LEFT JOIN notes n ON n.topic_id = t.id
       LEFT JOIN resources r ON r.topic_id = t.id
       WHERE s.owner_id = $1 AND s.archived_at IS NULL`,
      [ownerId]
    ),
    query<TopicQueryRow>(
      `SELECT
         t.id, t.title, t.status,
         s.id AS subject_id, s.title AS subject_title,
         sec.title AS section_title,
         n.plain_text,
         GREATEST(t.updated_at, COALESCE(n.updated_at, t.updated_at)) AS updated_at
       FROM topics t
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects s ON s.id = sec.subject_id
       LEFT JOIN notes n ON n.topic_id = t.id
       WHERE s.owner_id = $1 AND s.archived_at IS NULL
       ORDER BY GREATEST(t.updated_at, COALESCE(n.updated_at, t.updated_at)) DESC
       LIMIT 50`,
      [ownerId]
    ),
    query<ResourceQueryRow>(
      `SELECT
         r.id, r.title, r.url,
         t.id AS topic_id, t.title AS topic_title,
         s.title AS subject_title, r.created_at
       FROM resources r
       JOIN topics t ON t.id = r.topic_id
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects s ON s.id = sec.subject_id
       WHERE s.owner_id = $1 AND s.archived_at IS NULL
       ORDER BY r.created_at DESC
       LIMIT 30`,
      [ownerId]
    ),
    listSubjects(ownerId, { archived: false, limit: 12 }),
  ]);

  const m = metricsRes.rows[0];
  return {
    metrics: {
      totalTopics: Number(m?.total_topics ?? 0),
      withNotes: Number(m?.with_notes ?? 0),
      inPipeline: Number(m?.in_pipeline ?? 0),
      published: Number(m?.published ?? 0),
      totalResources: Number(m?.total_resources ?? 0),
    },
    topics: topicsRes.rows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
      subjectId: row.subject_id,
      subjectTitle: row.subject_title,
      sectionTitle: row.section_title,
      hasNote: Boolean(row.plain_text?.trim()),
      noteExcerpt: toExcerpt(row.plain_text),
      updatedAt: row.updated_at.toISOString(),
    })),
    references: refsRes.rows.map((row) => ({
      id: row.id,
      title: row.title,
      url: row.url,
      topicId: row.topic_id,
      topicTitle: row.topic_title,
      subjectTitle: row.subject_title,
      createdAt: row.created_at.toISOString(),
    })),
    subjects: subjectsRes.items,
  };
}
