import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import {
  deleteSubject,
  getSubjectById,
  updateSubject,
} from "@/services/subjects.service";

const patchSubjectSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(160).optional(),
    description: z.string().max(2000).nullable().optional(),
    goal: z.string().max(500).nullable().optional(),
    targetDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "targetDate must be YYYY-MM-DD.")
      .nullable()
      .optional(),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const subject = await getSubjectById(user.appUserId, subjectId);
    return jsonOk(subject);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const body = await parseJsonBody(request, patchSubjectSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    const updated = await updateSubject(user.appUserId, subjectId, body);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    await deleteSubject(user.appUserId, subjectId);
    return noContent();
  });
}
