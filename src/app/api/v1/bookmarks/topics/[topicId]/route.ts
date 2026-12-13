import { jsonOk, noContent, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { setTopicBookmark } from "@/services/p1.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const res = await setTopicBookmark(user.appUserId, topicId, true);
    return jsonOk(res);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    await setTopicBookmark(user.appUserId, topicId, false);
    return noContent();
  });
}
