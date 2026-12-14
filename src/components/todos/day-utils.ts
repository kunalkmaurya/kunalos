import type { TodoDto } from "@/services/todos.service";

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function selectedDay(value: string | null, now = new Date()) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (dateKey(parsed) === value) return value;
  }
  return dateKey(now);
}

export function shiftDay(day: string, amount: number) {
  const [year, month, date] = day.split("-").map(Number);
  const shifted = new Date(year, month - 1, date);
  shifted.setDate(shifted.getDate() + amount);
  return dateKey(shifted);
}

export function dayLabel(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(year, month - 1, date));
}

export function dayTasks(todos: TodoDto[], day: string) {
  return todos.filter((todo) => todo.dueDate === day);
}
