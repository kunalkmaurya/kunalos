import { z } from "zod";
import { jsonCreated, jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { createQuestion, listQuestions } from "@/services/questions.service";

const createQuestionSchema = z
  .object({
    question: z.string().trim().min(1, "Question is required.").max(500),
    answer: z.string().max(4000).optional(),
    difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    return jsonOk(await listQuestions(user.appUserId, topicId));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, createQuestionSchema);
    const created = await createQuestion(user.appUserId, topicId, body);
    return jsonCreated(created, `/api/v1/questions/${created.id}`);
  });
}
