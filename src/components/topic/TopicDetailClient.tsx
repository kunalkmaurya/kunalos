"use client";

import { CheckSquare, FileText, HelpCircle, Link2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { InterviewQuestionsTab } from "@/components/topic/InterviewQuestionsTab";
import { NoteEditor } from "@/components/topic/NoteEditor";
import { ResourcesPanel } from "@/components/topic/ResourcesPanel";
import { TagsPanel } from "@/components/topic/TagsPanel";
import { TasksPanel } from "@/components/topic/TasksPanel";
import { TopicHeaderBar } from "@/components/topic/TopicHeaderBar";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { apiFetch } from "@/lib/api-client";
import { emitOutlineChanged } from "@/lib/outline-events";
import type { NoteDto, QuestionDto, ResourceDto, TagDto, TaskDto, TopicDto } from "@/types/domain";

export interface TopicDetailInitial {
  topic: TopicDto;
  subject: { id: string; title: string; archivedAt: string | null };
  section: { id: string; title: string };
  note: NoteDto | null;
  resources: ResourceDto[];
  tasks: TaskDto[];
  tags: TagDto[];
  questions: QuestionDto[];
  isBookmarked: boolean;
}

type TopicTab = "notes" | "resources" | "tasks" | "questions";

export function TopicDetailClient({ initial, allTags }: { initial: TopicDetailInitial; allTags: TagDto[] }) {
  const router = useRouter();
  const [topic, setTopic] = useState(initial.topic);
  const [tab, setTab] = useState<TopicTab>("notes");
  const [bookmarked, setBookmarked] = useState(initial.isBookmarked);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readOnly = Boolean(initial.subject.archivedAt);

  async function patchTopic(patch: Partial<TopicDto>) {
    setError(null);
    try {
      setTopic(await apiFetch<TopicDto>(`/api/v1/topics/${topic.id}`, { method: "PATCH", body: JSON.stringify(patch) }));
      emitOutlineChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update topic.");
    }
  }

  async function toggleBookmark() {
    setError(null);
    try {
      await apiFetch(`/api/v1/bookmarks/topics/${topic.id}`, { method: bookmarked ? "DELETE" : "PUT" });
      setBookmarked(!bookmarked);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update bookmark.");
    }
  }

  async function handleDelete() {
    await apiFetch(`/api/v1/topics/${topic.id}`, { method: "DELETE" });
    router.push(`/subjects/${initial.subject.id}`);
    router.refresh();
  }

  const tabs: Array<{ id: TopicTab; label: string; count?: number; icon: typeof FileText }> = [
    { id: "notes", label: "Notes", icon: FileText },
    { id: "resources", label: "Resources", count: initial.resources.length, icon: Link2 },
    { id: "tasks", label: "Tasks & Tags", count: initial.tasks.length, icon: CheckSquare },
    { id: "questions", label: "Interview Questions", count: initial.questions.length, icon: HelpCircle },
  ];

  return (
    <div className="flex w-full flex-1 flex-col space-y-4">
      <TopicHeaderBar topic={topic} subject={initial.subject} section={initial.section} bookmarked={bookmarked} readOnly={readOnly} onPatch={patchTopic} onToggleBookmark={toggleBookmark} onRequestDelete={() => setConfirmDelete(true)} />

      <nav aria-label="Topic sections" className="flex flex-wrap gap-1 rounded-md border border-[#e0e0e0] bg-white p-1.5 shadow-2xs">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors ${
                active ? "bg-[#0f62fe] text-white" : "text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.label}</span>
              {t.count !== undefined ? (
                <span className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] ${active ? "bg-white/20 text-white" : "bg-[#f4f4f4] text-[#525252]"}`}>
                  {t.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {error ? <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">{error}</div> : null}

      {tab === "notes" ? <NoteEditor topicId={topic.id} initialNote={initial.note} readOnly={readOnly} /> : null}
      {tab === "resources" ? <ResourcesPanel topicId={topic.id} initial={initial.resources} readOnly={readOnly} /> : null}
      {tab === "tasks" ? (
        <div className="grid gap-5 md:grid-cols-2">
          <TasksPanel topicId={topic.id} initial={initial.tasks} readOnly={readOnly} />
          <TagsPanel topicId={topic.id} initialAssigned={initial.tags} initialAllTags={allTags} readOnly={readOnly} />
        </div>
      ) : null}
      {tab === "questions" ? <InterviewQuestionsTab topicId={topic.id} initial={initial.questions} readOnly={readOnly} /> : null}

      <ConfirmModal open={confirmDelete} title={`Delete "${topic.title}"?`} message="This permanently removes this topic, its note, resources, checklist items, and questions." onConfirm={() => void handleDelete()} onCancel={() => setConfirmDelete(false)} />
    </div>
  );
}
