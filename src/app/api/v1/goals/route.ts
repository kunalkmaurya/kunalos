import { jsonCreated, jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { goalSchema } from "@/lib/goal-schema";
import { createGoal, listGoals } from "@/services/goals.service";
export async function GET(request: Request) {
  return withApiAuth(request, async ({user}) => jsonOk(await listGoals(user.appUserId)));
}
export async function POST(request: Request) {
  return withApiAuth(request, async ({user}) => {
    const goal = await createGoal(user.appUserId, await parseJsonBody(request, goalSchema));
    return jsonCreated(goal, `/api/v1/goals/${goal.id}`);
  });
}
