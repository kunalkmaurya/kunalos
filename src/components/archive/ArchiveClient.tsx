"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { apiFetch } from "@/lib/api-client";
import type { SubjectDto } from "@/types/domain";

export function ArchiveClient({ initial }: { initial: SubjectDto[] }) {
  const [subjects, setSubjects] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    title: string;
    message: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRestore(subjectId: string) {
    setError(null);
    try {
      await apiFetch(`/api/v1/subjects/${subjectId}/restore`, { method: "POST" });
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore subject.");
    }
  }

  async function requestDelete(sub: SubjectDto) {
    setError(null);
    try {
      const impact = await apiFetch<{ sections: number; topics: number; notes: number }>(
        `/api/v1/subjects/${sub.id}/impact`
      );
      setDeleteTarget({
        id: sub.id,
        title: `Delete "${sub.title}" permanently?`,
        message: `This removes ${impact.sections} section(s), ${impact.topics} topic(s), and ${impact.notes} note(s).`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check impact.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/api/v1/subjects/${deleteTarget.id}`, { method: "DELETE" });
      setSubjects((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete subject.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-semibold tracking-tight">Archive</h1>
        <p className="mt-1 text-sm text-[#525252]">
          Archived subjects are read-only and excluded from dashboard totals.
        </p>
      </div>

      {error ? (
        <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="divide-y divide-[#e0e0e0] border border-[#e0e0e0] bg-white">
        {subjects.length === 0 ? (
          <p className="p-6 text-sm text-[#525252]">No archived subjects.</p>
        ) : (
          subjects.map((sub) => (
            <div key={sub.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-[220px] flex-1">
                <Link
                  href={`/subjects/${sub.id}`}
                  className="text-base font-semibold text-[#161616] hover:text-[#0f62fe]"
                >
                  {sub.title}
                </Link>
                <div className="mt-2 max-w-xs">
                  <ProgressBar progress={sub.progress} />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleRestore(sub.id)}
                  className="bg-[#0f62fe] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0353e9]"
                >
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => void requestDelete(sub)}
                  className="border border-[#da1e28] px-3 py-1.5 text-xs text-[#da1e28] hover:bg-[#fff1f1]"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.title ?? ""}
        message={deleteTarget?.message ?? ""}
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
