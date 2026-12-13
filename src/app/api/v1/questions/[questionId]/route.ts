import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { deleteQuestion, updateQuestion } from "@/services/questions.service";

const patchQuestionSchema = z
  .object({
    question: z.string().trim().min(1).max(500).optional(),
    answer: z.string().max(4000).optional(),
    difficulty: z.enum(["easy", "medium", "hard"]).optional(),
    isMastered: z.boolean().optional(),
  })
  .strict();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { questionId } = await context.params;
    assertUuid(questionId, "questionId");
    const body = await parseJsonBody(request, patchQuestionSchema);
    if (Object.keys(body).length === 0) {
      throw new ApiError(400, "VALIDATION_ERROR", "At least one field is required.");
    }
    return jsonOk(await updateQuestion(user.appUserId, questionId, body));
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { questionId } = await context.params;
    assertUuid(questionId, "questionId");
    await deleteQuestion(user.appUserId, questionId);
    return noContent();
  });
}
