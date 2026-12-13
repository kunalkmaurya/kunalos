"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SectionCard } from "@/components/subject/SectionCard";
import { SubjectHeader } from "@/components/subject/SubjectHeader";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { apiFetch } from "@/lib/api-client";
import { emitOutlineChanged } from "@/lib/outline-events";
import type { SectionDto, SubjectDto, TopicDto, TopicStatus } from "@/types/domain";

type Outline = {
  subject: SubjectDto;
  sections: Array<SectionDto & { topics: TopicDto[] }>;
};

export function SubjectDetailClient({ initial }: { initial: Outline }) {
  const router = useRouter();
  const [outline, setOutline] = useState(initial);
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    kind: "subject" | "section" | "topic";
    id: string;
    title: string;
    message: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const readOnly = Boolean(outline.subject.archivedAt);

  const reload = async () => {
    setOutline(await apiFetch<Outline>(`/api/v1/subjects/${outline.subject.id}/outline`));
    emitOutlineChanged();
  };

  async function run(fn: () => Promise<void>) {
    setError(null);
    try { await fn(); } catch (err) { setError(err instanceof Error ? err.message : "Action failed."); }
  }
  async function handleAddSection(e: FormEvent) {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    await run(async () => {
      await apiFetch(`/api/v1/subjects/${outline.subject.id}/sections`, {
        method: "POST",
        body: JSON.stringify({ title: newSectionTitle.trim() }),
      });
      setNewSectionTitle("");
      await reload();
    });
  }

  async function handleConfirmDelete() {
    if (!confirmState) return;
    setBusy(true);
    try {
      if (confirmState.kind === "subject") {
        await apiFetch(`/api/v1/subjects/${confirmState.id}`, { method: "DELETE" });
        router.push("/");
        router.refresh();
        return;
      }
      const url =
        confirmState.kind === "section"
          ? `/api/v1/sections/${confirmState.id}`
          : `/api/v1/topics/${confirmState.id}`;
      await apiFetch(url, { method: "DELETE" });
      setConfirmState(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-5">
      <SubjectHeader
        subject={outline.subject}
        onSaveMeta={(patch) => run(() => apiFetch(`/api/v1/subjects/${outline.subject.id}`, { method: "PATCH", body: JSON.stringify(patch) }).then(reload))}
        onToggleBookmark={() => run(() => apiFetch(`/api/v1/bookmarks/subjects/${outline.subject.id}`, { method: outline.subject.isBookmarked ? "DELETE" : "PUT" }).then(reload))}
        onArchiveToggle={() => run(() => apiFetch(`/api/v1/subjects/${outline.subject.id}/${readOnly ? "restore" : "archive"}`, { method: "POST" }).then(reload))}
        onRequestDelete={() =>
          void run(async () => {
            const i = await apiFetch<{ sections: number; topics: number; notes: number }>(`/api/v1/subjects/${outline.subject.id}/impact`);
            setConfirmState({
              kind: "subject",
              id: outline.subject.id,
              title: `Delete "${outline.subject.title}"?`,
              message: `This permanently removes ${i.sections} section(s), ${i.topics} topic(s), and ${i.notes} note(s).`,
            });
          })
        }
      />

      {error ? (
        <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      {outline.sections.map((sec, idx) => (
        <SectionCard
          key={sec.id}
          section={sec}
          topics={sec.topics}
          allSections={outline.sections}
          index={idx}
          totalSections={outline.sections.length}
          readOnly={readOnly}
          onRenameSection={(id, title) => run(() => apiFetch(`/api/v1/sections/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }).then(reload))}
          onMoveSection={(i, delta) =>
            run(async () => {
              const next = [...outline.sections];
              [next[i], next[i + delta]] = [next[i + delta], next[i]];
              await apiFetch(`/api/v1/subjects/${outline.subject.id}/sections/order`, { method: "PUT", body: JSON.stringify({ ids: next.map((s) => s.id) }) });
              await reload();
            })
          }
          onDeleteSection={(s) => setConfirmState({ kind: "section", id: s.id, title: `Delete section "${s.title}"?`, message: `This permanently deletes "${s.title}" and its ${sec.topics.length} topic(s).` })}
          onAddTopic={(sectionId, title) => run(() => apiFetch(`/api/v1/sections/${sectionId}/topics`, { method: "POST", body: JSON.stringify({ title }) }).then(reload))}
          onStatusChange={(topicId, status: TopicStatus) => run(() => apiFetch(`/api/v1/topics/${topicId}`, { method: "PATCH", body: JSON.stringify({ status }) }).then(reload))}
          onReorderTopics={(sectionId, ids) => run(() => apiFetch(`/api/v1/sections/${sectionId}/topics/order`, { method: "PUT", body: JSON.stringify({ ids }) }).then(reload))}
          onMoveTopicToSection={(topicId, targetSectionId) =>
            run(async () => {
              const target = outline.sections.find((s) => s.id === targetSectionId);
              await apiFetch(`/api/v1/topics/${topicId}/move`, { method: "POST", body: JSON.stringify({ targetSectionId, targetIndex: target ? target.topics.length : 0 }) });
              await reload();
            })
          }
          onDeleteTopic={(t) => setConfirmState({ kind: "topic", id: t.id, title: `Delete topic "${t.title}"?`, message: `This permanently removes "${t.title}", its note, resources, and tasks.` })}
        />
      ))}

      {!readOnly ? (
        <form onSubmit={handleAddSection} className="flex gap-2 border border-[#e0e0e0] bg-white p-5">
          <input type="text" value={newSectionTitle} onChange={(e) => setNewSectionTitle(e.target.value)} placeholder="New section title..." aria-label="New section title" className="h-10 flex-1 border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm" />
          <button type="submit" disabled={!newSectionTitle.trim()} className="h-10 bg-[#0f62fe] px-5 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50">
            Add section
          </button>
        </form>
      ) : null}

      <ConfirmModal open={Boolean(confirmState)} title={confirmState?.title ?? ""} message={confirmState?.message ?? ""} busy={busy} onConfirm={handleConfirmDelete} onCancel={() => setConfirmState(null)} />
    </div>
  );
}
