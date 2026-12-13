import { jsonOk, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { getSubjectOutline } from "@/services/subjects.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const outline = await getSubjectOutline(user.appUserId, subjectId);
    return jsonOk(outline);
  });
}
