"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TodoAddForm } from "@/components/todos/TodoAddForm";
import { TodoItemRow } from "@/components/todos/TodoItemRow";
import { TodoKanbanBoard } from "@/components/todos/TodoKanbanBoard";
import { TodosFilterBar } from "@/components/todos/TodosFilterBar";
import { TopicTasksList } from "@/components/todos/TopicTasksList";
import { apiFetch } from "@/lib/api-client";
import type { LinkedTopicTaskDto, TodoDto, TodosDashboardData, TodoStatus } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";

export function TodosDashboardClient({ initial }: { initial: TodosDashboardData }) {
  const searchParams = useSearchParams();
  const activeView = searchParams.get("view") || "all";

  const [todos, setTodos] = useState<TodoDto[]>(initial.todos);
  const [topicTasks, setTopicTasks] = useState<LinkedTopicTaskDto[]>(initial.topicTasks);
  const [priorityFilter, setPriorityFilter] = useState<"all" | TopicPriority>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingCount = todos.filter((t) => !t.isDone).length;
  const completedCount = todos.filter((t) => t.isDone).length;
  const highCount = todos.filter((t) => !t.isDone && t.priority === "high").length;

  async function patchTodo(id: string, body: { isDone?: boolean; status?: TodoStatus }) {
    setBusyId(id);
    setError(null);
    try {
      const updated = await apiFetch<TodoDto>(`/api/v1/todos/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update todo.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeTodo(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await apiFetch(`/api/v1/todos/${id}`, { method: "DELETE" });
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete todo.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleTopicTask(task: LinkedTopicTaskDto) {
    setBusyId(task.id);
    setError(null);
    try {
      await apiFetch(`/api/v1/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isDone: !task.isDone }),
      });
      setTopicTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, isDone: !t.isDone } : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update topic task.");
    } finally {
      setBusyId(null);
    }
  }

  const visibleTodos = todos.filter((t) => {
    if (activeView === "pending" && t.isDone) return false;
    if (activeView === "completed" && !t.isDone) return false;
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    return true;
  });

  const metrics = [
    { label: "Pending", value: pendingCount, hint: "Open personal todos" },
    { label: "Completed", value: completedCount, hint: "Finished items" },
    { label: "High Priority", value: highCount, hint: "Needs focus" },
    { label: "Topic Tasks", value: topicTasks.filter((t) => !t.isDone).length, hint: "From study topics" },
  ];

  return (
    <div className="w-full space-y-6">
      <div className="space-y-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">Workspace / Todo</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#161616]">Todo Management</h1>
          <p className="mt-1 text-sm text-[#525252]">Track personal action items, priorities, due dates, and topic tasks.</p>
        </div>
        <TodoAddForm onCreated={(t) => setTodos((prev) => [t, ...prev])} onError={setError} />
      </div>

      {error ? (
        <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">{m.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#161616]">{m.value}</p>
            <p className="mt-1 text-xs text-[#525252]">{m.hint}</p>
          </div>
        ))}
      </div>

      <TodosFilterBar
        activeView={activeView}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
      />

      {activeView === "topic-tasks" ? (
        <TopicTasksList tasks={topicTasks} busyId={busyId} onToggle={toggleTopicTask} />
      ) : activeView === "board" ? (
        <TodoKanbanBoard
          todos={visibleTodos}
          busyId={busyId}
          onMove={(t, status) => patchTodo(t.id, { status })}
          onDelete={removeTodo}
        />
      ) : visibleTodos.length === 0 ? (
        <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
          No todos match this view. Add one above to get started.
        </p>
      ) : (
        <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
          {visibleTodos.map((todo) => (
            <TodoItemRow
              key={todo.id}
              todo={todo}
              busy={busyId === todo.id}
              onToggle={(t) => patchTodo(t.id, { isDone: !t.isDone })}
              onDelete={removeTodo}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
