import { z } from "zod";
import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { assertUuid, NOTE_MAX_BYTES } from "@/lib/validation";
import { getNote, saveNote } from "@/services/notes.service";

const putNoteSchema = z
  .object({
    expectedVersion: z.number().int().min(1).nullable(),
    content: z.record(z.string(), z.unknown()),
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const note = await getNote(user.appUserId, topicId);
    return jsonOk(note);
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, putNoteSchema, NOTE_MAX_BYTES + 1024);
    const saved = await saveNote(
      user.appUserId,
      topicId,
      body.expectedVersion,
      body.content
    );
    return jsonOk(saved);
  });
}
