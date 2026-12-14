"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TodoMetrics } from "@/components/todos/TodoMetrics";
import { MonthDashboard } from "@/components/todos/MonthDashboard";
import { DayDashboard } from "@/components/todos/DayDashboard";
import { selectedDay } from "@/components/todos/day-utils";
import { selectedMonth } from "@/components/todos/month-utils";
import { todoCategories } from "@/components/todos/todo-categories";
import { TodoOverviewContent } from "@/components/todos/TodoOverviewContent";
import { WeekDashboard } from "@/components/todos/WeekDashboard";
import { selectedWeek } from "@/components/todos/week-utils";
import { TodoPageHeader } from "@/components/todos/TodoPageHeader";
import { TodosFilterBar } from "@/components/todos/TodosFilterBar";
import { defaultDueDate, filterOverviewTodos, type TodoPageView } from "@/components/todos/todo-period";
import { apiFetch } from "@/lib/api-client";
import type { LinkedTopicTaskDto, TodoDto, TodosDashboardData, TodoStatus } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";

export function TodosDashboardClient({ initial }: { initial: TodosDashboardData }) {
  const searchParams = useSearchParams();
  const activeView = searchParams.get("view") || "overview";
  const periodView = (["month", "week", "day"] as string[]).includes(activeView)
    ? activeView as TodoPageView : null;
  const month = selectedMonth(searchParams.get("month"));
  const week = selectedWeek(searchParams.get("week"));
  const day = selectedDay(searchParams.get("day"));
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

  async function updatePeriodTodo(todo: TodoDto, body: { title?: string; dueDate?: string; priority?: TopicPriority; category?: string }) {
    setBusyId(todo.id);
    setError(null);
    try {
      const updated = await apiFetch<TodoDto>(`/api/v1/todos/${todo.id}`, {
        method: "PATCH", body: JSON.stringify(body),
      });
      setTodos((prev) => prev.map((item) => item.id === todo.id ? updated : item));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
      return false;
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

  const visibleTodos = filterOverviewTodos(todos, activeView, priorityFilter);

  return (
    <div className="w-full space-y-6">
      <TodoPageHeader view={periodView} formKey={periodView === "month" ? month : periodView === "week" ? week : periodView === "day" ? day : "overview"}
        categories={todoCategories(todos)}
        defaultDueDate={defaultDueDate(periodView, month, week, day)}
        onCreated={(t) => setTodos((prev) => [t, ...prev])} onError={setError} />

      {error ? (
        <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      {activeView !== "month" && activeView !== "week" && activeView !== "day" ? <TodoMetrics pending={pendingCount} completed={completedCount} high={highCount}
        topicTasks={topicTasks.filter((t) => !t.isDone).length} />
      : null}

      {!periodView ? <TodosFilterBar
        activeView={activeView}
        priorityFilter={priorityFilter}
        onPriorityChange={setPriorityFilter}
      /> : null}

      {activeView === "month" ? (
        <MonthDashboard month={month} todos={todos} busyId={busyId}
          onToggle={(todo) => patchTodo(todo.id, { isDone: !todo.isDone })}
          onMove={(todo, status) => patchTodo(todo.id, { status })}
          onUpdate={updatePeriodTodo}
          onDelete={(id) => { if (window.confirm("Delete this task?")) void removeTodo(id); }} />
      ) : activeView === "week" ? (
        <WeekDashboard week={week} todos={todos} busyId={busyId}
          onToggle={(todo) => patchTodo(todo.id, { isDone: !todo.isDone })}
          onMove={(todo, status) => patchTodo(todo.id, { status })}
          onUpdate={updatePeriodTodo}
          onDelete={(id) => { if (window.confirm("Delete this task?")) void removeTodo(id); }} />
      ) : activeView === "day" ? (
        <DayDashboard day={day} todos={todos} busyId={busyId}
          onToggle={(todo) => patchTodo(todo.id, { isDone: !todo.isDone })}
          onMove={(todo, status) => patchTodo(todo.id, { status })}
          onUpdate={updatePeriodTodo}
          onDelete={(id) => { if (window.confirm("Delete this task?")) void removeTodo(id); }} />
      ) : (
        <TodoOverviewContent view={activeView} todos={visibleTodos} topicTasks={topicTasks} busyId={busyId}
          onToggle={(t) => patchTodo(t.id, { isDone: !t.isDone })}
          onMove={(t, status) => patchTodo(t.id, { status })} onDelete={removeTodo} onToggleTopic={toggleTopicTask} />
      )}
    </div>
  );
}
