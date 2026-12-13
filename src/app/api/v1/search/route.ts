import { ApiError } from "@/lib/api-error";
import { jsonList, withApiAuth } from "@/lib/api-handler";
import { checkRateLimit } from "@/lib/security";
import { parsePagination } from "@/lib/validation";
import { searchContent, type ArchiveFilter } from "@/services/search.service";

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    checkRateLimit(`search:${user.appUserId}`, 60, 60_000);
    const url = new URL(request.url);
    const q = url.searchParams.get("q") ?? "";
    const rawArchived = url.searchParams.get("archived") ?? "all";
    if (
      rawArchived !== "all" &&
      rawArchived !== "true" &&
      rawArchived !== "false"
    ) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "archived must be all, true, or false.",
        { fields: { archived: "Invalid filter" } }
      );
    }

    const { limit, cursor } = parsePagination(url.searchParams);
    const { items, nextCursor } = await searchContent(user.appUserId, {
      q,
      archived: rawArchived as ArchiveFilter,
      limit,
      cursor,
    });
    return jsonList(items, nextCursor);
  });
}
