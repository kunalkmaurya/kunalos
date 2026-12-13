"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { TaskDto } from "@/types/domain";

export function TasksPanel({
  topicId,
  initial,
  readOnly,
}: {
  topicId: string;
  initial: TaskDto[];
  readOnly: boolean;
}) {
  const [tasks, setTasks] = useState(initial);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      const created = await apiFetch<TaskDto>(`/api/v1/topics/${topicId}/tasks`, {
        method: "POST",
        body: JSON.stringify({ title: title.trim() }),
      });
      setTasks((prev) => [...prev, created]);
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add task.");
    }
  }

  async function handleToggle(task: TaskDto) {
    try {
      const updated = await apiFetch<TaskDto>(`/api/v1/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isDone: !task.isDone }),
      });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
    }
  }

  async function handleDelete(taskId: string) {
    try {
      await apiFetch(`/api/v1/tasks/${taskId}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
    }
  }

  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <h2 className="text-sm font-semibold text-[#161616]">Checklist</h2>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-[#da1e28]">
          {error}
        </p>
      ) : null}
      {tasks.length === 0 ? (
        <p className="mt-3 text-xs text-[#525252]">No checklist items yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#e0e0e0]">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center justify-between gap-2 py-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={task.isDone}
                  disabled={readOnly}
                  onChange={() => void handleToggle(task)}
                  className="h-4 w-4 accent-[#0f62fe]"
                />
                <span className={task.isDone ? "line-through text-[#8d8d8d]" : ""}>
                  {task.title}
                </span>
              </label>
              {!readOnly ? (
                <button
                  type="button"
                  onClick={() => void handleDelete(task.id)}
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
        <form onSubmit={handleAdd} className="mt-4 flex gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add action item..."
            aria-label="New checklist task"
            className="h-9 flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-xs focus:border-[#0f62fe]"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="h-9 rounded-[3px] bg-[#0f62fe] px-3 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-40"
          >
            Add
          </button>
        </form>
      ) : null}
    </section>
  );
}
