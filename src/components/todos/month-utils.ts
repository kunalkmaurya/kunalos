import type { TodoDto } from "@/services/todos.service";

export function selectedMonth(value: string | null, now = new Date()): string {
  if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(month: string, amount: number): string {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(year, number - 1 + amount, 1);
  return selectedMonth(null, date);
}

export function monthTasks(todos: TodoDto[], month: string): TodoDto[] {
  return todos.filter((todo) => todo.dueDate?.startsWith(`${month}-`));
}

export function monthWeeks(month: string, todos: TodoDto[]) {
  const [year, number] = month.split("-").map(Number);
  const lastDay = new Date(year, number, 0).getDate();
  const weeks: Array<{ label: string; tasks: TodoDto[] }> = [];
  for (let start = 1; start <= lastDay;) {
    const weekday = (new Date(year, number - 1, start).getDay() + 6) % 7;
    const end = Math.min(start + 6 - weekday, lastDay);
    const tasks = todos.filter((todo) => {
      const day = Number(todo.dueDate?.slice(8, 10));
      return day >= start && day <= end;
    });
    weeks.push({ label: `${start}–${end}`, tasks });
    start = end + 1;
  }
  return weeks;
}
