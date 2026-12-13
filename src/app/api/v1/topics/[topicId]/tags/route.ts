import { z } from "zod";
import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, uuidSchema } from "@/lib/validation";
import { setTopicTags } from "@/services/p1.service";

const putTopicTagsSchema = z
  .object({
    tagIds: z.array(uuidSchema).max(50),
  })
  .strict();

export async function PUT(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, putTopicTagsSchema);
    const tags = await setTopicTags(user.appUserId, topicId, body.tagIds);
    return jsonOk(tags);
  });
}
