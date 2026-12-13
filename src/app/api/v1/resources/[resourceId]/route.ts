import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, httpUrlSchema } from "@/lib/validation";
import { deleteResource, updateResource } from "@/services/resources.service";

const patchResourceSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(200).optional(),
    url: httpUrlSchema.optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { resourceId } = await context.params;
    assertUuid(resourceId, "resourceId");
    const body = await parseJsonBody(request, patchResourceSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    const updated = await updateResource(user.appUserId, resourceId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { resourceId } = await context.params;
    assertUuid(resourceId, "resourceId");
    await deleteResource(user.appUserId, resourceId);
    return noContent();
  });
}
