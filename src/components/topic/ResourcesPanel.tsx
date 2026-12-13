"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { ResourceDto } from "@/types/domain";

export function ResourcesPanel({
  topicId,
  initial,
  readOnly,
}: {
  topicId: string;
  initial: ResourceDto[];
  readOnly: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await apiFetch<ResourceDto>(
        `/api/v1/topics/${topicId}/resources`,
        {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), url: url.trim() }),
        }
      );
      setItems((prev) => [...prev, created]);
      setTitle("");
      setUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add resource.");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await apiFetch(`/api/v1/resources/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete resource.");
    }
  }

  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <h2 className="text-sm font-semibold text-[#161616]">Resources</h2>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-[#da1e28]">
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="mt-3 text-xs text-[#525252]">No resource links yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#e0e0e0]">
          {items.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 py-2">
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate text-sm text-[#0f62fe] hover:underline"
              >
                {r.title} ↗
              </a>
              {!readOnly ? (
                <button
                  type="button"
                  onClick={() => void handleDelete(r.id)}
                  className="text-xs text-[#da1e28] hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {!readOnly ? (
        <form onSubmit={handleAdd} className="mt-4 space-y-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Link title"
            aria-label="Resource title"
            className="h-9 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-xs focus:border-[#0f62fe]"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            aria-label="Resource URL"
            className="h-9 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-xs focus:border-[#0f62fe]"
          />
          <button
            type="submit"
            disabled={!title.trim() || !url.trim()}
            className="h-9 w-full rounded-[3px] bg-[#0f62fe] text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-40"
          >
            Add resource
          </button>
        </form>
      ) : null}
    </section>
  );
}
