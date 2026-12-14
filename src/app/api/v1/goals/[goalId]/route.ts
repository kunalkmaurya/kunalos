import { jsonOk, noContent, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { goalSchema } from "@/lib/goal-schema";
import { deleteGoal, updateGoal } from "@/services/goals.service";
export async function PATCH(request: Request, {params}: {params: Promise<{goalId: string}>}) {
  return withApiAuth(request, async ({user}) => jsonOk(await updateGoal(user.appUserId, (await params).goalId, await parseJsonBody(request, goalSchema))));
}
export async function DELETE(request: Request, {params}: {params: Promise<{goalId: string}>}) {
  return withApiAuth(request, async ({user}) => { await deleteGoal(user.appUserId, (await params).goalId); return noContent(); });
}
