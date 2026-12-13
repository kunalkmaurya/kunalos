"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { TodoDto } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";

export function TodoAddForm({
  onCreated,
  onError,
}: {
  onCreated: (todo: TodoDto) => void;
  onError: (msg: string | null) => void;
}) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TopicPriority>("normal");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    onError(null);
    try {
      const created = await apiFetch<TodoDto>("/api/v1/todos", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          priority,
          dueDate: dueDate || null,
        }),
      });
      setTitle("");
      setDueDate("");
      setPriority("normal");
      onCreated(created);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to create todo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a new todo..."
        aria-label="New todo title"
        className="h-10 min-w-56 flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
      />
      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value as TopicPriority)}
        aria-label="Todo priority"
        className="h-10 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs text-[#161616]"
      >
        <option value="high">High priority</option>
        <option value="normal">Normal</option>
        <option value="low">Low</option>
      </select>
      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        aria-label="Due date"
        className="h-10 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs text-[#161616]"
      />
      <button
        type="submit"
        disabled={saving || !title.trim()}
        className="h-10 rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
      >
        {saving ? "Adding..." : "Add Todo"}
      </button>
    </form>
  );
}
