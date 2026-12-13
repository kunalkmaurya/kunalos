import { z } from "zod";
import {
  jsonCreated,
  jsonOk,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { createTask, listTasks } from "@/services/p1.service";

const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(240),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const tasks = await listTasks(user.appUserId, topicId);
    return jsonOk(tasks);
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, createTaskSchema);
    const created = await createTask(user.appUserId, topicId, body.title);
    return jsonCreated(created, `/api/v1/tasks/${created.id}`);
  });
}
