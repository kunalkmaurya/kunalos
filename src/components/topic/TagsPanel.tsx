"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { TagDto } from "@/types/domain";

export function TagsPanel({
  topicId,
  initialAssigned,
  initialAllTags,
  readOnly,
}: {
  topicId: string;
  initialAssigned: TagDto[];
  initialAllTags: TagDto[];
  readOnly: boolean;
}) {
  const [allTags, setAllTags] = useState(initialAllTags);
  const [assignedIds, setAssignedIds] = useState<string[]>(
    initialAssigned.map((t) => t.id)
  );
  const [newTagName, setNewTagName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function toggleTag(tagId: string) {
    if (readOnly) return;
    const next = assignedIds.includes(tagId)
      ? assignedIds.filter((id) => id !== tagId)
      : [...assignedIds, tagId];
    setAssignedIds(next);
    setError(null);
    try {
      await apiFetch(`/api/v1/topics/${topicId}/tags`, {
        method: "PUT",
        body: JSON.stringify({ tagIds: next }),
      });
    } catch (err) {
      setAssignedIds(assignedIds);
      setError(err instanceof Error ? err.message : "Failed to update tags.");
    }
  }

  async function handleCreateTag(e: FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;
    setError(null);
    try {
      const created = await apiFetch<TagDto>("/api/v1/tags", {
        method: "POST",
        body: JSON.stringify({ name: newTagName.trim() }),
      });
      const nextIds = [...assignedIds, created.id];
      setAllTags((prev) => [...prev, created]);
      setAssignedIds(nextIds);
      setNewTagName("");
      await apiFetch(`/api/v1/topics/${topicId}/tags`, {
        method: "PUT",
        body: JSON.stringify({ tagIds: nextIds }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tag.");
    }
  }

  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <h2 className="text-sm font-semibold text-[#161616]">Tags</h2>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-[#da1e28]">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {allTags.length === 0 ? (
          <p className="text-xs text-[#525252]">No tags created yet.</p>
        ) : (
          allTags.map((tag) => {
            const active = assignedIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                disabled={readOnly}
                onClick={() => void toggleTag(tag.id)}
                className={`border px-2.5 py-1 text-xs ${
                  active
                    ? "border-[#0f62fe] bg-[#edf5ff] font-medium text-[#0043ce]"
                    : "border-[#c6c6c6] bg-[#f4f4f4] text-[#525252]"
                }`}
              >
                {active ? "✓ " : ""}
                {tag.name}
              </button>
            );
          })
        )}
      </div>
      {!readOnly ? (
        <form onSubmit={handleCreateTag} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="New tag..."
            aria-label="New tag name"
            className="h-9 flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-xs focus:border-[#0f62fe]"
          />
          <button
            type="submit"
            disabled={!newTagName.trim()}
            className="h-9 rounded-[3px] bg-[#0f62fe] px-3 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-40"
          >
            Create
          </button>
        </form>
      ) : null}
    </section>
  );
}
