"use client";

import { useState } from "react";
import type { TodoDto } from "@/services/todos.service";
import { Select } from "@/components/ui/Select";

const PRIORITIES = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
] as const;

export function MonthTaskRow({ todo, busy, onToggle, onUpdate, onDelete }: {
  todo: TodoDto;
  busy: boolean;
  onToggle: (todo: TodoDto) => void;
  onUpdate: (todo: TodoDto, body: { title?: string; dueDate?: string; priority?: TodoDto["priority"]; category?: string }) => Promise<boolean>;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [dueDate, setDueDate] = useState(todo.dueDate ?? "");
  const [priority, setPriority] = useState(todo.priority);
  const [category, setCategory] = useState(todo.category);

  async function save() {
    if (!title.trim() || !category.trim() || !dueDate) return;
    if (await onUpdate(todo, { title: title.trim(), dueDate, priority, category: category.trim() })) setEditing(false);
  }

  return (
    <li className="border-b border-[#e0e0e0] px-4 py-3 last:border-b-0">
      {editing ? (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Task title" value={title} onChange={(event) => setTitle(event.target.value)}
            className="h-9 min-w-40 flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-2 text-sm" />
          <input aria-label="Task category" value={category} maxLength={80} onChange={(event) => setCategory(event.target.value)}
            className="h-9 min-w-28 rounded-[3px] border border-[#c6c6c6] bg-white px-2 text-sm" />
          <input aria-label="Due date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)}
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2 text-sm" />
          <Select value={priority} onChange={setPriority} options={PRIORITIES}
            ariaLabel="Priority" className="h-9 min-w-28" />
          <button type="button" disabled={busy || !title.trim() || !category.trim() || !dueDate} onClick={() => void save()}
            className="rounded-[3px] bg-[#0f62fe] px-3 py-2 text-xs font-medium text-white disabled:opacity-50">Save</button>
          <button type="button" onClick={() => setEditing(false)} className="px-2 py-2 text-xs text-[#525252]">Cancel</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <input type="checkbox" aria-label={`Complete ${todo.title}`} checked={todo.isDone} disabled={busy}
            onChange={() => onToggle(todo)} className="h-4 w-4 accent-[#0f62fe]" />
          <span className={`min-w-32 flex-1 text-sm ${todo.isDone ? "text-[#525252] line-through" : "font-medium text-[#161616]"}`}>{todo.title}</span>
          <span className="text-xs text-[#525252]">{todo.dueDate}</span>
          <span className="rounded-[3px] bg-[#edf5ff] px-2 py-0.5 text-xs capitalize text-[#0f62fe]">{todo.priority}</span>
          <button type="button" disabled={busy} onClick={() => setEditing(true)} className="text-xs text-[#0f62fe]">Edit</button>
          <button type="button" disabled={busy} onClick={() => onDelete(todo.id)} className="text-xs text-[#da1e28]">Delete</button>
        </div>
      )}
    </li>
  );
}
