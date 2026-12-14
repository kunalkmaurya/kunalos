import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { deleteTodo, updateTodo } from "@/services/todos.service";

const patchTodoSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(240).optional(),
    category: z.string().trim().min(1, "Category is required.").max(80).optional(),
    isDone: z.boolean().optional(),
    status: z.enum(["todo", "in_progress", "done"]).optional(),
    priority: z.enum(["low", "normal", "high"]).optional(),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "dueDate must be YYYY-MM-DD.")
      .nullable()
      .optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ todoId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { todoId } = await context.params;
    assertUuid(todoId, "todoId");
    const body = await parseJsonBody(request, patchTodoSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    const updated = await updateTodo(user.appUserId, todoId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ todoId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { todoId } = await context.params;
    assertUuid(todoId, "todoId");
    await deleteTodo(user.appUserId, todoId);
    return noContent();
  });
}
