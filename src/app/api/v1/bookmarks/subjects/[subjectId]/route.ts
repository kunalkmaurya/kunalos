import { jsonOk, noContent, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { setSubjectBookmark } from "@/services/p1.service";

export async function PUT(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const res = await setSubjectBookmark(user.appUserId, subjectId, true);
    return jsonOk(res);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    await setSubjectBookmark(user.appUserId, subjectId, false);
    return noContent();
  });
}
