import { jsonOk, withApiAuth } from "@/lib/api-handler";
import { getDashboard } from "@/services/subjects.service";

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const dashboard = await getDashboard(user.appUserId);
    return jsonOk(dashboard);
  });
}
