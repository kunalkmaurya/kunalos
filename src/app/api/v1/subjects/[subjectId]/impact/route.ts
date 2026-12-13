import { jsonOk, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { getSubjectDeleteImpact } from "@/services/subjects.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const impact = await getSubjectDeleteImpact(user.appUserId, subjectId);
    return jsonOk(impact);
  });
}
