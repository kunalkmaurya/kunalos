import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { deleteTask, updateTask } from "@/services/p1.service";

const patchTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(240).optional(),
    isDone: z.boolean().optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { taskId } = await context.params;
    assertUuid(taskId, "taskId");
    const body = await parseJsonBody(request, patchTaskSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    const updated = await updateTask(user.appUserId, taskId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { taskId } = await context.params;
    assertUuid(taskId, "taskId");
    await deleteTask(user.appUserId, taskId);
    return noContent();
  });
}
