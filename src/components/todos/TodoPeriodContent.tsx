"use client";

import { TodoItemRow } from "@/components/todos/TodoItemRow";
import { TodoKanbanBoard } from "@/components/todos/TodoKanbanBoard";
import { getTodoPeriod, type TodoPageView } from "@/components/todos/todo-period";
import { groupTodosByCategory } from "@/components/todos/todo-categories";
import type { TodoDto, TodoStatus } from "@/services/todos.service";

export function TodoPeriodContent({ view, todos, busyId, onToggle, onMove, onDelete }: {
  view: TodoPageView;
  todos: TodoDto[];
  busyId: string | null;
  onToggle: (todo: TodoDto) => void;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onDelete: (id: string) => void;
}) {
  const period = getTodoPeriod(view);
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-[#161616]">{view === "day" ? "Daily board" : `${view === "week" ? "Weekly" : "Monthly"} tasks`}</h2>
        <p className="mt-1 text-sm text-[#525252]">Due {period.label} · {todos.length} tasks</p>
      </div>
      {todos.length === 0 ? (
        <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
          No tasks are due in this {view}. Add one with a due date in this period.
        </p>
      ) : (
        <div className="space-y-5">{groupTodosByCategory(todos).map((group) => (
          <section key={group.label} className="space-y-2">
            <h3 className="text-base font-semibold text-[#161616]">{group.label} <span className="text-xs font-normal text-[#525252]">{group.todos.length}</span></h3>
            {view === "day" ? <TodoKanbanBoard todos={group.todos} busyId={busyId} onMove={onMove} onDelete={onDelete} /> : (
              <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
                {group.todos.map((todo) => <TodoItemRow key={todo.id} todo={todo} busy={busyId === todo.id} onToggle={onToggle} onDelete={onDelete} />)}
              </ul>
            )}
          </section>
        ))}</div>
      )}
    </section>
  );
}
