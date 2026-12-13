import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import {
  assertUuid,
  topicPrioritySchema,
  topicStatusSchema,
} from "@/lib/validation";
import {
  deleteTopic,
  getTopicDetail,
  updateTopic,
} from "@/services/topics.service";

const patchTopicSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(160).optional(),
    status: topicStatusSchema.optional(),
    priority: topicPrioritySchema.optional(),
    reviewAt: z.string().datetime().nullable().optional(),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const detail = await getTopicDetail(user.appUserId, topicId);
    return jsonOk(detail);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, patchTopicSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    const updated = await updateTopic(user.appUserId, topicId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    await deleteTopic(user.appUserId, topicId);
    return noContent();
  });
}
