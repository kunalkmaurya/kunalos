import { z } from "zod";
import {
  jsonCreated,
  jsonOk,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import { createSection, listSections } from "@/services/sections.service";

const createSectionSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(160),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const sections = await listSections(user.appUserId, subjectId);
    return jsonOk(sections);
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ subjectId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { subjectId } = await context.params;
    assertUuid(subjectId, "subjectId");
    const body = await parseJsonBody(request, createSectionSchema);
    const created = await createSection(user.appUserId, subjectId, body.title);
    return jsonCreated(created, `/api/v1/sections/${created.id}`);
  });
}
