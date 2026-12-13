import { jsonOk, withApiAuth } from "@/lib/api-handler";
import { listBookmarks } from "@/services/p1.service";

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const bookmarks = await listBookmarks(user.appUserId);
    return jsonOk(bookmarks);
  });
}
