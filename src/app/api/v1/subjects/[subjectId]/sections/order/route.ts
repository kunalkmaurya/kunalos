import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, orderIdsSchema } from "@/lib/validation";
import { reorderSections } from "@/services/sections.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const body = await parseJsonBody(request, orderIdsSchema);
    const ids = await reorderSections(user.appUserId, subjectId, body.ids);
    return jsonOk({ ids });
  });
}
