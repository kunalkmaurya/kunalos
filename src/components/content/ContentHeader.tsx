"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { SubjectDto } from "@/types/domain";

export function ContentHeader({ onError }: { onError: (msg: string | null) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleQuickCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    onError(null);
    try {
      const created = await apiFetch<SubjectDto>("/api/v1/subjects", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), description: "Content subject" }),
      });
      setTitle("");
      router.push(`/subjects/${created.id}`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to create content subject.");
      setCreating(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
          Workspace / Content
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#161616]">
          Content Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#525252]">
          Plan articles, technical notes, drafts, and publishing pipelines.
        </p>
      </div>

      <form onSubmit={handleQuickCreate} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New content subject..."
          aria-label="New content subject"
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
  );
}
