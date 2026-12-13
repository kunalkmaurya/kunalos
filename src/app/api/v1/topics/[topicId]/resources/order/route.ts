import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, orderIdsSchema } from "@/lib/validation";
import { reorderResources } from "@/services/resources.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, orderIdsSchema);
    const ids = await reorderResources(user.appUserId, topicId, body.ids);
    return jsonOk({ ids });
  });
}
