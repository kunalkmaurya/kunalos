import type { TodoDto } from "@/services/todos.service";
import type { TopicPriority } from "@/types/domain";
import { selectedMonth } from "@/components/todos/month-utils";
import { selectedWeek } from "@/components/todos/week-utils";

export type TodoPageView = "overview" | "month" | "week" | "day";

export function filterOverviewTodos(todos: TodoDto[], view: string, priority: "all" | TopicPriority) {
  return todos.filter((todo) => {
    if (view === "pending" && todo.isDone) return false;
    if (view === "completed" && !todo.isDone) return false;
    return priority === "all" || todo.priority === priority;
  });
}

export function defaultDueDate(view: TodoPageView | null, month: string, week: string, day: string) {
  const today = getTodoPeriod("day").start;
  if (view === "month") return month === selectedMonth(null) ? today : `${month}-01`;
  if (view === "week") return week === selectedWeek(null) ? today : week;
  return view === "day" ? day : "";
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodoPeriod(view: TodoPageView, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  if (view === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  } else if (view === "week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
  }
  const format = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
  return {
    start: dateKey(start),
    end: dateKey(end),
    label: view === "day" ? format.format(start) : `${format.format(start)} – ${format.format(end)}`,
  };
}

export function todosForPeriod(todos: TodoDto[], view: TodoPageView, now = new Date()) {
  if (view === "overview") return todos;
  const period = getTodoPeriod(view, now);
  return todos.filter((todo) => todo.dueDate && todo.dueDate >= period.start && todo.dueDate <= period.end);
}
