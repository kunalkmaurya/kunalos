import { z } from "zod";
import {
  jsonCreated,
  jsonList,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { assertUuid, parsePagination } from "@/lib/validation";
import { createTopic, listTopics } from "@/services/topics.service";

const createTopicSchema = z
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
    const url = new URL(request.url);
    const { limit, cursor } = parsePagination(url.searchParams);
    const { items, nextCursor } = await listTopics(user.appUserId, sectionId, {
      limit,
      cursor,
    });
    return jsonList(items, nextCursor);
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ sectionId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { sectionId } = await context.params;
    assertUuid(sectionId, "sectionId");
    const body = await parseJsonBody(request, createTopicSchema);
    const created = await createTopic(user.appUserId, sectionId, body.title);
    return jsonCreated(created, `/api/v1/topics/${created.id}`);
  });
}
