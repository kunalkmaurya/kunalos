import { z } from "zod";
import {
  jsonCreated,
  jsonList,
  parseJsonBody,
  withApiAuth,
} from "@/lib/api-handler";
import { parsePagination } from "@/lib/validation";
import { createSubject, listSubjects } from "@/services/subjects.service";

const createSubjectSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(160),
    description: z.string().max(2000).nullable().optional(),
    goal: z.string().max(500).nullable().optional(),
    targetDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "targetDate must be YYYY-MM-DD.")
      .nullable()
      .optional(),
  })
  .strict();

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const url = new URL(request.url);
    const archived = url.searchParams.get("archived") === "true";
    const { limit, cursor } = parsePagination(url.searchParams);
    const { items, nextCursor } = await listSubjects(user.appUserId, {
      archived,
      limit,
      cursor,
    });
    return jsonList(items, nextCursor);
  });
}

export async function POST(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const body = await parseJsonBody(request, createSubjectSchema);
    const created = await createSubject(user.appUserId, body);
    return jsonCreated(created, `/api/v1/subjects/${created.id}`);
  });
}
