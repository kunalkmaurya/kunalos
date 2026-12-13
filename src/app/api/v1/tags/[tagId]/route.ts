import { z } from "zod";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { deleteTag, updateTag } from "@/services/p1.service";

const tagSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(48),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ tagId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { tagId } = await context.params;
    assertUuid(tagId, "tagId");
    const body = await parseJsonBody(request, tagSchema);
    const updated = await updateTag(user.appUserId, tagId, body.name);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ tagId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { tagId } = await context.params;
    assertUuid(tagId, "tagId");
    await deleteTag(user.appUserId, tagId);
    return noContent();
  });
}
