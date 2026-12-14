import type { TodoDto } from "@/services/todos.service";

export function todoCategories(todos: TodoDto[]): string[] {
  const names = new Map<string, string>();
  for (const todo of todos) {
    const category = todo.category.trim();
    const key = category.toLocaleLowerCase();
    if (category && !names.has(key)) names.set(key, category);
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}

export function groupTodosByCategory(todos: TodoDto[]) {
  const groups = new Map<string, { label: string; todos: TodoDto[] }>();
  for (const todo of todos) {
    const key = todo.category.trim().toLocaleLowerCase();
    const group = groups.get(key);
    if (group) group.todos.push(todo);
    else groups.set(key, { label: todo.category.trim(), todos: [todo] });
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}
