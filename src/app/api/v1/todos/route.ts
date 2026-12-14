import { z } from "zod";
import { jsonCreated, jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { createTodo, listTodosDashboard } from "@/services/todos.service";

const createTodoSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(240),
    category: z.string().trim().min(1, "Category is required.").max(80),
    priority: z.enum(["low", "normal", "high"]).optional(),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "dueDate must be YYYY-MM-DD.")
      .nullable()
      .optional(),
  })
  .strict();

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const data = await listTodosDashboard(user.appUserId);
    return jsonOk(data);
  });
}

export async function POST(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const body = await parseJsonBody(request, createTodoSchema);
    const created = await createTodo(user.appUserId, body);
    return jsonCreated(created, `/api/v1/todos/${created.id}`);
  });
}
