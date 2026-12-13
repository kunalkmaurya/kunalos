"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { apiFetch } from "@/lib/api-client";
import type { SubjectDto } from "@/types/domain";

export function SubjectsListClient({ initial }: { initial: SubjectDto[] }) {
  const [subjects, setSubjects] = useState(initial);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await apiFetch<SubjectDto>("/api/v1/subjects", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
        }),
      });
      setSubjects((prev) => [...prev, created]);
      setTitle("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
    } finally {
      setBusy(false);
    }
  }

  async function moveSubject(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= subjects.length) return;
    const next = [...subjects];
    [next[index], next[target]] = [next[target], next[index]];
    setSubjects(next);
    setError(null);
    try {
      await apiFetch("/api/v1/subjects/order", {
        method: "PUT",
        body: JSON.stringify({ ids: next.map((s) => s.id) }),
      });
    } catch (err) {
      setSubjects(subjects);
      setError(err instanceof Error ? err.message : "Failed to reorder subjects.");
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-semibold tracking-tight">Subjects</h1>
        <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Subject title"
            aria-label="Subject title"
            className="h-10 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            aria-label="Subject description"
            className="h-10 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm"
          />
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="h-10 rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            Add subject
          </button>
        </form>
      </div>

      {error ? (
        <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="divide-y divide-[#e0e0e0] border border-[#e0e0e0] bg-white">
        {subjects.length === 0 ? (
          <p className="p-6 text-sm text-[#525252]">No active subjects yet.</p>
        ) : (
          subjects.map((sub, idx) => (
            <div key={sub.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-[220px] flex-1">
                <Link
                  href={`/subjects/${sub.id}`}
                  className="text-base font-semibold text-[#161616] hover:text-[#0f62fe]"
                >
                  {sub.title}
                </Link>
                {sub.description ? (
                  <p className="mt-1 text-xs text-[#525252]">{sub.description}</p>
                ) : null}
                <div className="mt-3 max-w-xs">
                  <ProgressBar progress={sub.progress} />
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveSubject(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move ${sub.title} up`}
                  className="border border-[#c6c6c6] px-2.5 py-1 text-xs hover:bg-[#f4f4f4] disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveSubject(idx, 1)}
                  disabled={idx === subjects.length - 1}
                  aria-label={`Move ${sub.title} down`}
                  className="border border-[#c6c6c6] px-2.5 py-1 text-xs hover:bg-[#f4f4f4] disabled:opacity-40"
                >
                  ↓
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
