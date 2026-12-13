import { ApiError } from "@/lib/api-error";
import { jsonList, withApiAuth } from "@/lib/api-handler";
import { parsePagination } from "@/lib/validation";
import { listDueReviews } from "@/services/topics.service";

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const url = new URL(request.url);
    const dueBefore = url.searchParams.get("dueBefore") ?? undefined;
    if (dueBefore && Number.isNaN(Date.parse(dueBefore))) {
      throw new ApiError(400, "VALIDATION_ERROR", "dueBefore must be ISO 8601.", {
        fields: { dueBefore: "Invalid timestamp" },
      });
    }
    const { limit, cursor } = parsePagination(url.searchParams);
    const { items, nextCursor } = await listDueReviews(user.appUserId, {
      dueBefore,
      limit,
      cursor,
    });
    return jsonList(items, nextCursor);
  });
}
