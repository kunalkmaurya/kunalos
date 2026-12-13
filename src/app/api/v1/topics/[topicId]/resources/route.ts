import { z } from "zod";
import {
  jsonCreated,
  jsonOk,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { assertUuid, httpUrlSchema } from "@/lib/validation";
import { createResource, listResources } from "@/services/resources.service";

const createResourceSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(200),
    url: httpUrlSchema,
  })
  .strict();

export async function GET(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const items = await listResources(user.appUserId, topicId);
    return jsonOk(items);
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ topicId: string }> }
) {
  return withApiAuth(request, async ({ user }) => {
    const { topicId } = await context.params;
    assertUuid(topicId, "topicId");
    const body = await parseJsonBody(request, createResourceSchema);
    const created = await createResource(user.appUserId, topicId, body);
    return jsonCreated(created, `/api/v1/resources/${created.id}`);
  });
}
