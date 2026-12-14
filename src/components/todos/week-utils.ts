import type { TodoDto } from "@/services/todos.service";

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseDate(value: string | null, now: Date): Date {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return now;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return dateKey(parsed) === value ? parsed : now;
}

export function selectedWeek(value: string | null, now = new Date()) {
  const start = parseDate(value, now);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return dateKey(start);
}

export function shiftWeek(week: string, amount: number) {
  const date = parseDate(week, new Date());
  date.setDate(date.getDate() + amount * 7);
  return selectedWeek(dateKey(date));
}

export function weekRange(week: string) {
  const start = parseDate(week, new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const format = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
  return { start: dateKey(start), end: dateKey(end), label: `${format.format(start)} – ${format.format(end)}` };
}

export function weekTasks(todos: TodoDto[], week: string) {
  const { start, end } = weekRange(week);
  return todos.filter((todo) => todo.dueDate && todo.dueDate >= start && todo.dueDate <= end);
}

export function weekDays(week: string, todos: TodoDto[]) {
  const start = parseDate(week, new Date());
  const format = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" });
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    const key = dateKey(date);
    return { key, label: format.format(date), tasks: todos.filter((todo) => todo.dueDate === key) };
  });
}
