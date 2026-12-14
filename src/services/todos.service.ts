import { query } from "@/db/pool";
import { ApiError } from "@/lib/api-error";
import type { TopicPriority } from "@/types/domain";

export type TodoStatus = "todo" | "in_progress" | "done";

export interface TodoDto {
  id: string;
  title: string;
  isDone: boolean;
  status: TodoStatus;
  priority: TopicPriority;
  category: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LinkedTopicTaskDto {
  id: string;
  title: string;
  isDone: boolean;
  topicId: string;
  topicTitle: string;
  subjectTitle: string;
  updatedAt: string;
}

export interface TodosDashboardData {
  todos: TodoDto[];
  topicTasks: LinkedTopicTaskDto[];
}

interface TodoRow {
  id: string;
  title: string;
  is_done: boolean;
  status: TodoStatus;
  priority: TopicPriority;
  category: string;
  due_date: string | null;
  created_at: Date;
  updated_at: Date;
}

interface TopicTaskRow {
  id: string;
  title: string;
  is_done: boolean;
  topic_id: string;
  topic_title: string;
  subject_title: string;
  updated_at: Date;
}

function mapTodoRow(row: TodoRow): TodoDto {
  return {
    id: row.id,
    title: row.title,
    isDone: row.is_done,
    status: row.status,
    priority: row.priority,
    category: row.category,
    dueDate: row.due_date,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listTodosDashboard(ownerId: string): Promise<TodosDashboardData> {
  const [todosRes, tasksRes] = await Promise.all([
    query<TodoRow>(
      `SELECT id, title, is_done, status, priority, category, to_char(due_date, 'YYYY-MM-DD') AS due_date, created_at, updated_at
       FROM todos
       WHERE owner_id = $1
       ORDER BY is_done ASC,
         CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END ASC,
         due_date ASC NULLS LAST,
         created_at DESC`,
      [ownerId]
    ),
    query<TopicTaskRow>(
      `SELECT tt.id, tt.title, tt.is_done,
              t.id AS topic_id, t.title AS topic_title,
              s.title AS subject_title, tt.updated_at
       FROM topic_tasks tt
       JOIN topics t ON t.id = tt.topic_id
       JOIN sections sec ON sec.id = t.section_id
       JOIN subjects s ON s.id = sec.subject_id
       WHERE s.owner_id = $1 AND s.archived_at IS NULL
       ORDER BY tt.is_done ASC, tt.updated_at DESC
       LIMIT 50`,
      [ownerId]
    ),
  ]);

  return {
    todos: todosRes.rows.map(mapTodoRow),
    topicTasks: tasksRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      isDone: r.is_done,
      topicId: r.topic_id,
      topicTitle: r.topic_title,
      subjectTitle: r.subject_title,
      updatedAt: r.updated_at.toISOString(),
    })),
  };
}

export async function createTodo(
  ownerId: string,
  input: { title: string; category: string; priority?: TopicPriority; dueDate?: string | null; status?: TodoStatus }
): Promise<TodoDto> {
  const status = input.status ?? "todo";
  const isDone = status === "done";
  const res = await query<TodoRow>(
    `INSERT INTO todos (owner_id, title, is_done, status, priority, category, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, title, is_done, status, priority, category, to_char(due_date, 'YYYY-MM-DD') AS due_date, created_at, updated_at`,
    [ownerId, input.title.trim(), isDone, status, input.priority ?? "normal", input.category.trim(), input.dueDate ?? null]
  );
  return mapTodoRow(res.rows[0]);
}

export async function updateTodo(
  ownerId: string,
  todoId: string,
  input: {
    title?: string;
    isDone?: boolean;
    status?: TodoStatus;
    priority?: TopicPriority;
    category?: string;
    dueDate?: string | null;
  }
): Promise<TodoDto> {
  const sets: string[] = [];
  const params: unknown[] = [ownerId, todoId];

  if (input.title !== undefined) {
    params.push(input.title.trim());
    sets.push(`title = $${params.length}`);
  }
  if (input.status !== undefined) {
    params.push(input.status);
    sets.push(`status = $${params.length}`);
    params.push(input.status === "done");
    sets.push(`is_done = $${params.length}`);
  } else if (input.isDone !== undefined) {
    params.push(input.isDone);
    sets.push(`is_done = $${params.length}`);
    params.push(input.isDone ? "done" : "todo");
    sets.push(`status = $${params.length}`);
  }
  if (input.priority !== undefined) {
    params.push(input.priority);
    sets.push(`priority = $${params.length}`);
  }
  if (input.category !== undefined) {
    params.push(input.category.trim());
    sets.push(`category = $${params.length}`);
  }
  if (input.dueDate !== undefined) {
    params.push(input.dueDate);
    sets.push(`due_date = $${params.length}`);
  }

  const res = await query<TodoRow>(
    `UPDATE todos
     SET ${sets.join(", ")}
     WHERE owner_id = $1 AND id = $2
     RETURNING id, title, is_done, status, priority, category, to_char(due_date, 'YYYY-MM-DD') AS due_date, created_at, updated_at`,
    params
  );

  if (!res.rows[0]) {
    throw new ApiError(404, "NOT_FOUND", "Todo not found.");
  }
  return mapTodoRow(res.rows[0]);
}

export async function deleteTodo(ownerId: string, todoId: string): Promise<void> {
  const res = await query(`DELETE FROM todos WHERE owner_id = $1 AND id = $2`, [ownerId, todoId]);
  if ((res.rowCount ?? 0) === 0) {
    throw new ApiError(404, "NOT_FOUND", "Todo not found.");
  }
}
