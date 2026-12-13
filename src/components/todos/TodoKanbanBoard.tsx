"use client";

import { useState } from "react";
import { TodoKanbanCard } from "@/components/todos/TodoKanbanCard";
import type { TodoDto, TodoStatus } from "@/services/todos.service";

const COLUMNS: Array<{ key: TodoStatus; label: string; dot: string }> = [
  { key: "todo", label: "To Do", dot: "bg-[#8d8d8d]" },
  { key: "in_progress", label: "In Progress", dot: "bg-[#0f62fe]" },
  { key: "done", label: "Done", dot: "bg-[#198038]" },
];

export function TodoKanbanBoard({
  todos,
  busyId,
  onMove,
  onDelete,
}: {
  todos: TodoDto[];
  busyId: string | null;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<TodoStatus | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {COLUMNS.map((col, colIdx) => {
        const items = todos.filter((t) => t.status === col.key);
        const isOver = overCol === col.key;
        const prevCol = colIdx > 0 ? COLUMNS[colIdx - 1] : null;
        const nextCol = colIdx < COLUMNS.length - 1 ? COLUMNS[colIdx + 1] : null;

        return (
          <section
            key={col.key}
            aria-label={`${col.label} column`}
            onDragOver={(e) => {
              e.preventDefault();
              if (overCol !== col.key) setOverCol(col.key);
            }}
            onDragLeave={() => setOverCol(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOverCol(null);
              const id = e.dataTransfer.getData("text/plain") || dragId;
              setDragId(null);
              const found = todos.find((t) => t.id === id);
              if (found && found.status !== col.key) onMove(found, col.key);
            }}
            className={`flex min-h-64 flex-col rounded-md border p-3 transition-colors ${
              isOver ? "border-[#0f62fe] bg-[#edf5ff]/40" : "border-[#e0e0e0] bg-[#f4f4f4]"
            }`}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} aria-hidden="true" />
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#161616]">
                  {col.label}
                </h2>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] text-[#525252]">
                {items.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-2.5">
              {items.length === 0 ? (
                <p className="rounded-[3px] border border-dashed border-[#c6c6c6] p-4 text-center text-xs text-[#6f6f6f]">
                  Drop items here
                </p>
              ) : (
                items.map((todo) => (
                  <TodoKanbanCard
                    key={todo.id}
                    todo={todo}
                    busy={busyId === todo.id}
                    overdue={Boolean(todo.status !== "done" && todo.dueDate && todo.dueDate < today)}
                    prevCol={prevCol}
                    nextCol={nextCol}
                    onDragStart={setDragId}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                    onMove={onMove}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
