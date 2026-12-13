"use client";

import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import type { TodoDto, TodoStatus } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";

const PRIORITY_STYLE: Record<TopicPriority, string> = {
  high: "bg-[#fff1f1] text-[#da1e28]",
  normal: "bg-[#edf5ff] text-[#0043ce]",
  low: "bg-[#f4f4f4] text-[#525252]",
};

export function TodoKanbanCard({
  todo,
  busy,
  overdue,
  prevCol,
  nextCol,
  onDragStart,
  onDragEnd,
  onMove,
  onDelete,
}: {
  todo: TodoDto;
  busy: boolean;
  overdue: boolean;
  prevCol: { key: TodoStatus; label: string } | null;
  nextCol: { key: TodoStatus; label: string } | null;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article
      draggable={!busy}
      onDragStart={(e) => {
        onDragStart(todo.id);
        e.dataTransfer.setData("text/plain", todo.id);
      }}
      onDragEnd={onDragEnd}
      className="cursor-grab rounded-[3px] border border-[#e0e0e0] bg-white p-3 shadow-2xs active:cursor-grabbing"
    >
      <p className={`text-sm font-medium ${todo.status === "done" ? "text-[#8d8d8d] line-through" : "text-[#161616]"}`}>
        {todo.title}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className={`rounded-[3px] px-1.5 py-0.5 text-[10px] font-medium capitalize ${PRIORITY_STYLE[todo.priority]}`}>
            {todo.priority}
          </span>
          {todo.dueDate ? (
            <span className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] ${overdue ? "bg-[#fff1f1] text-[#da1e28]" : "bg-[#f4f4f4] text-[#525252]"}`}>
              {todo.dueDate}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {prevCol ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onMove(todo, prevCol.key)}
              title={`Move to ${prevCol.label}`}
              aria-label={`Move ${todo.title} to ${prevCol.label}`}
              className="rounded-[3px] p-1 text-[#525252] hover:bg-[#f4f4f4] disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          ) : null}
          {nextCol ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onMove(todo, nextCol.key)}
              title={`Move to ${nextCol.label}`}
              aria-label={`Move ${todo.title} to ${nextCol.label}`}
              className="rounded-[3px] p-1 text-[#525252] hover:bg-[#f4f4f4] disabled:opacity-50"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            disabled={busy}
            onClick={() => onDelete(todo.id)}
            aria-label={`Delete ${todo.title}`}
            className="rounded-[3px] p-1 text-[#6f6f6f] hover:bg-[#fff1f1] hover:text-[#da1e28] disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
