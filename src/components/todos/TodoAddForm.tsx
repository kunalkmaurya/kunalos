"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { TodoDto } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";
import { Select } from "@/components/ui/Select";

const PRIORITIES = [
  { value: "high", label: "High priority" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
] as const;

export function TodoAddForm({
  onCreated,
  onError,
  defaultDueDate = "",
  categories = [],
}: {
  onCreated: (todo: TodoDto) => void;
  onError: (msg: string | null) => void;
  defaultDueDate?: string;
  categories?: string[];
}) {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TopicPriority>("normal");
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [category, setCategory] = useState("General");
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
          category: category.trim() || "General",
          priority,
          dueDate: dueDate || null,
        }),
      });
      setTitle("");
      setCategory("General");
      setDueDate(defaultDueDate);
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
      <input value={category} onChange={(event) => setCategory(event.target.value)}
        list="todo-categories" maxLength={80} placeholder="Category (e.g. DSA)" aria-label="Task category"
        className="h-10 min-w-36 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm" />
      <datalist id="todo-categories">{categories.map((name) => <option key={name} value={name} />)}</datalist>
      <Select value={priority} onChange={setPriority} options={PRIORITIES}
        ariaLabel="Todo priority" className="h-10 min-w-36" />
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
