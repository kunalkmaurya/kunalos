import type { Progress } from "@/lib/progress";

export type TopicStatus = "not_started" | "learning" | "reviewing" | "completed";
export type TopicPriority = "low" | "normal" | "high";

export interface SubjectDto {
  id: string;
  title: string;
  description: string | null;
  goal: string | null;
  targetDate: string | null;
  position: number;
  archivedAt: string | null;
  progress: Progress;
  isBookmarked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SectionDto {
  id: string;
  subjectId: string;
  title: string;
  position: number;
  progress: Progress;
  createdAt: string;
  updatedAt: string;
}

export interface TagDto {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface TopicDto {
  id: string;
  sectionId: string;
  title: string;
  status: TopicStatus;
  priority: TopicPriority;
  reviewAt: string | null;
  position: number;
  tags?: TagDto[];
  isBookmarked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TopicSummaryDto extends TopicDto {
  subject: { id: string; title: string; archivedAt: string | null };
  section: { id: string; title: string };
}

export interface NoteDto {
  topicId: string;
  content: Record<string, unknown>;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceDto {
  id: string;
  topicId: string;
  title: string;
  url: string;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDto {
  id: string;
  topicId: string;
  title: string;
  isDone: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type QuestionDifficulty = "easy" | "medium" | "hard";

export interface QuestionDto {
  id: string;
  topicId: string;
  question: string;
  answer: string;
  difficulty: QuestionDifficulty;
  isMastered: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardDto {
  progress: Progress;
  subjects: SubjectDto[];
  learningTopics: TopicSummaryDto[];
  reviewingTopics: TopicSummaryDto[];
  dueReviewCount: number;
  recentTopics: TopicSummaryDto[];
  bookmarks: {
    subjects: SubjectDto[];
    topics: TopicSummaryDto[];
  };
}

export interface SearchResultDto {
  type: "subject" | "section" | "topic" | "note";
  id: string;
  title: string;
  subject: { id: string; title: string };
  section: { id: string; title: string } | null;
  excerpt: string;
  isArchived: boolean;
  url: string;
}
