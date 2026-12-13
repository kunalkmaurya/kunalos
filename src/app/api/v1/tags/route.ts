import { z } from "zod";
import {
  jsonCreated,
  jsonOk,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { createTag, listTags } from "@/services/p1.service";

const tagSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(48),
  })
  .strict();

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const tags = await listTags(user.appUserId);
    return jsonOk(tags);
  });
}

export async function POST(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const body = await parseJsonBody(request, tagSchema);
    const created = await createTag(user.appUserId, body.name);
    return jsonCreated(created, `/api/v1/tags/${created.id}`);
  });
}
