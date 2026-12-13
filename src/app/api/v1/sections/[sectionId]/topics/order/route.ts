import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, orderIdsSchema } from "@/lib/validation";
import { reorderTopics } from "@/services/topics.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ sectionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { sectionId } = await context.params;
    assertUuid(sectionId, "sectionId");
    const body = await parseJsonBody(request, orderIdsSchema);
    const ids = await reorderTopics(user.appUserId, sectionId, body.ids);
    return jsonOk({ ids });
  });
}
