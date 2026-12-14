"use client";

import { TodoItemRow } from "@/components/todos/TodoItemRow";
import { TodoKanbanBoard } from "@/components/todos/TodoKanbanBoard";
import { TopicTasksList } from "@/components/todos/TopicTasksList";
import { groupTodosByCategory } from "@/components/todos/todo-categories";
import type { LinkedTopicTaskDto, TodoDto, TodoStatus } from "@/services/todos.service";

export function TodoOverviewContent({ view, todos, topicTasks, busyId, onToggle, onMove, onDelete, onToggleTopic }: {
  view: string;
  todos: TodoDto[];
  topicTasks: LinkedTopicTaskDto[];
  busyId: string | null;
  onToggle: (todo: TodoDto) => void;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onDelete: (id: string) => void;
  onToggleTopic: (task: LinkedTopicTaskDto) => void;
}) {
  if (view === "topic-tasks") return <TopicTasksList tasks={topicTasks} busyId={busyId} onToggle={onToggleTopic} />;
  if (todos.length === 0) return (
    <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
      No todos match this view. Add one above to get started.
    </p>
  );
  return (
    <div className="space-y-5">
      {groupTodosByCategory(todos).map((group) => (
        <section key={group.label} className="space-y-2">
          <h2 className="text-base font-semibold text-[#161616]">{group.label} <span className="text-xs font-normal text-[#525252]">{group.todos.length}</span></h2>
          {view === "board" ? <TodoKanbanBoard todos={group.todos} busyId={busyId} onMove={onMove} onDelete={onDelete} /> : (
            <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
              {group.todos.map((todo) => <TodoItemRow key={todo.id} todo={todo} busy={busyId === todo.id}
                onToggle={onToggle} onDelete={onDelete} />)}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
