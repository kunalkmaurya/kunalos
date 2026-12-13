"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SubjectCard } from "@/components/dashboard/SubjectCard";
import { apiFetch } from "@/lib/api-client";
import type { AreaConfig } from "@/lib/workspace-areas";
import type { SubjectDto } from "@/types/domain";

export function AreaDashboardClient({
  config,
  subjects = [],
  showGoalsOnly = false,
}: {
  config: AreaConfig;
  subjects?: SubjectDto[];
  showGoalsOnly?: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleSubjects = showGoalsOnly
    ? subjects.filter((s) => Boolean(s.goal || s.targetDate))
    : subjects;

  async function handleQuickCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const created = await apiFetch<SubjectDto>("/api/v1/subjects", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: `${config.title} subject`,
          ...(showGoalsOnly ? { goal: title.trim() } : {}),
        }),
      });
      setTitle("");
      router.push(`/subjects/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
      setCreating(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
            {config.eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#161616]">
            {config.title}
          </h1>
          <p className="mt-1 text-sm text-[#525252]">{config.subtitle}</p>
        </div>

        <form onSubmit={handleQuickCreate} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`New ${config.key} subject...`}
            aria-label={`New ${config.key} subject`}
            className="h-10 w-56 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
          />
          <button
            type="submit"
            disabled={creating || !title.trim()}
            className="h-10 rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            {creating ? "Creating..." : "Create"}
          </button>
        </form>
      </div>

      {error ? (
        <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {config.metrics.map((m) => (
          <div key={m.label} className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">
              {m.label}
            </p>
            <p className="mt-2 text-lg font-semibold text-[#161616]">{m.value}</p>
            <p className="mt-1 text-xs text-[#525252]">{m.hint}</p>
          </div>
        ))}
      </div>

      {visibleSubjects.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#161616]">
              {showGoalsOnly ? "Subjects with Active Goals" : "Active Subjects"}
            </h2>
            <Link href="/subjects" className="text-xs font-medium text-[#0f62fe] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSubjects.map((sub) => (
              <SubjectCard key={sub.id} subject={sub} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        {config.highlights.map((item) => (
          <article key={item.title} className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#161616]">{item.title}</h2>
              <span className="rounded-[3px] bg-[#edf5ff] px-2 py-0.5 text-[11px] font-bold uppercase text-[#0f62fe]">
                {item.status}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#525252]">{item.detail}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
