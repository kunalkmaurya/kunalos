import { jsonOk, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { restoreSubject } from "@/services/subjects.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const updated = await restoreSubject(user.appUserId, subjectId);
    return jsonOk(updated);
  });
}
