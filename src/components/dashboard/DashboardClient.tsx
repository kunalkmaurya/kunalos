"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DashboardMetrics } from "@/components/dashboard/DashboardMetrics";
import { DashboardTopicList } from "@/components/dashboard/DashboardTopicList";
import { SubjectCard } from "@/components/dashboard/SubjectCard";
import { apiFetch } from "@/lib/api-client";
import type { DashboardDto, SubjectDto } from "@/types/domain";

export function DashboardClient({ initial }: { initial: DashboardDto }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateSubject(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setCreating(true);
    try {
      const created = await apiFetch<SubjectDto>("/api/v1/subjects", {
        method: "POST",
        body: JSON.stringify({ title: title.trim() }),
      });
      setTitle("");
      setData((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
            Workspace Overview
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#161616]">
            Dashboard
          </h1>
        </div>
        <form onSubmit={handleCreateSubject} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New subject title..."
            aria-label="New subject title"
            className="h-10 w-60 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
          />
          <button
            type="submit"
            disabled={creating || !title.trim()}
            className="h-10 rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            {creating ? "Adding..." : "Create subject"}
          </button>
        </form>
      </div>

      {error ? (
        <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <DashboardMetrics data={data} />

      {data.bookmarks.subjects.length > 0 || data.bookmarks.topics.length > 0 ? (
        <section className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#525252]">
            Pinned Bookmarks
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {data.bookmarks.subjects.map((s) => (
              <Link key={s.id} href={`/subjects/${s.id}`} className="rounded-[3px] border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-medium text-[#161616] hover:border-[#0f62fe] hover:text-[#0f62fe]">
                ★ {s.title}
              </Link>
            ))}
            {data.bookmarks.topics.map((t) => (
              <Link key={t.id} href={`/topics/${t.id}`} className="rounded-[3px] border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-medium text-[#161616] hover:border-[#0f62fe] hover:text-[#0f62fe]">
                ★ {t.title}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#161616]">Active Subjects</h2>
          <Link href="/subjects" className="text-xs font-medium text-[#0f62fe] hover:underline">
            Manage order →
          </Link>
        </div>
        {data.subjects.length === 0 ? (
          <div className="rounded-md border border-[#e0e0e0] bg-white p-8 text-sm text-[#525252] shadow-2xs">
            No active subjects yet. Create your first subject above to start
            organizing sections, topics, and notes.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.subjects.map((sub) => (
              <SubjectCard key={sub.id} subject={sub} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <DashboardTopicList title="Currently Learning" emptyText="No topics marked In progress yet." topics={data.learningTopics} />
        <DashboardTopicList title="Reviewing" emptyText="No topics marked Reviewing yet." topics={data.reviewingTopics} />
      </div>

      {data.recentTopics.length > 0 ? (
        <DashboardTopicList title="Recently Updated" emptyText="" topics={data.recentTopics} />
      ) : null}
    </div>
  );
}
