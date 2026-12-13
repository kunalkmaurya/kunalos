import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { orderIdsSchema } from "@/lib/validation";
import { reorderSubjects } from "@/services/subjects.service";

export async function PUT(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const body = await parseJsonBody(request, orderIdsSchema);
    const ids = await reorderSubjects(user.appUserId, body.ids);
    return jsonOk({ ids });
  });
}
