import { z } from "zod";
import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid } from "@/lib/validation";
import {
  deleteSection,
  getSectionById,
  updateSection,
} from "@/services/sections.service";

const patchSectionSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(160),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ sectionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { sectionId } = await context.params;
    assertUuid(sectionId, "sectionId");
    const section = await getSectionById(user.appUserId, sectionId);
    return jsonOk(section);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sectionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { sectionId } = await context.params;
    assertUuid(sectionId, "sectionId");
    const body = await parseJsonBody(request, patchSectionSchema);
    const updated = await updateSection(user.appUserId, sectionId, body.title);
    return jsonOk(updated);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ sectionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { sectionId } = await context.params;
    assertUuid(sectionId, "sectionId");
    await deleteSection(user.appUserId, sectionId);
    return noContent();
  });
}
