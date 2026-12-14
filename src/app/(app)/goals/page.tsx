import { requirePageUser } from "@/lib/current-user";
import { GoalsDashboard } from "@/components/goals/GoalsDashboard";
import { listGoals } from "@/services/goals.service";

export default async function GoalsDashboardPage() {
  const user = await requirePageUser("/goals");
  return <GoalsDashboard initialGoals={await listGoals(user.appUserId)} />;
}
