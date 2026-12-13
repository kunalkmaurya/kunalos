"use client";

import { Trash2 } from "lucide-react";
import type { TodoDto } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";

const PRIORITY_STYLE: Record<TopicPriority, string> = {
  high: "bg-[#fff1f1] text-[#da1e28]",
  normal: "bg-[#edf5ff] text-[#0043ce]",
  low: "bg-[#f4f4f4] text-[#525252]",
};

export function TodoItemRow({
  todo,
  busy,
  onToggle,
  onDelete,
}: {
  todo: TodoDto;
  busy: boolean;
  onToggle: (todo: TodoDto) => void;
  onDelete: (id: string) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const overdue = Boolean(!todo.isDone && todo.dueDate && todo.dueDate < today);

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={todo.isDone}
          disabled={busy}
          onChange={() => onToggle(todo)}
          className="h-4 w-4 shrink-0 rounded border-[#8d8d8d] accent-[#0f62fe]"
        />
        <span
          className={`truncate text-sm ${
            todo.isDone ? "text-[#8d8d8d] line-through" : "font-medium text-[#161616]"
          }`}
        >
          {todo.title}
        </span>
      </label>

      <div className="flex shrink-0 items-center gap-2">
        <span className={`rounded-[3px] px-2 py-0.5 text-[11px] font-medium capitalize ${PRIORITY_STYLE[todo.priority]}`}>
          {todo.priority}
        </span>
        {todo.dueDate ? (
          <span
            className={`rounded-[3px] px-2 py-0.5 font-mono text-[11px] ${
              overdue ? "bg-[#fff1f1] font-medium text-[#da1e28]" : "bg-[#f4f4f4] text-[#525252]"
            }`}
          >
            {todo.dueDate}
          </span>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={() => onDelete(todo.id)}
          aria-label={`Delete ${todo.title}`}
          className="rounded-[3px] p-1 text-[#6f6f6f] hover:bg-[#fff1f1] hover:text-[#da1e28] disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}
