import { z } from "zod";
import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, uuidSchema } from "@/lib/validation";
import { moveTopic } from "@/services/topics.service";

const moveTopicSchema = z
  .object({
    targetSectionId: uuidSchema,
    targetIndex: z.number().int().min(0),
  })
  .strict();

export async function POST(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, moveTopicSchema);
    const moved = await moveTopic(
      user.appUserId,
      topicId,
      body.targetSectionId,
      body.targetIndex
    );
    return jsonOk(moved);
  });
}
