import { AreaDashboardClient } from "@/components/workspace/AreaDashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { WORKSPACE_AREAS } from "@/lib/workspace-areas";
import { listSubjects } from "@/services/subjects.service";

export default async function GoalsDashboardPage() {
  const user = await requirePageUser("/goals");
  const { items } = await listSubjects(user.appUserId, { archived: false, limit: 100 });
  return (
    <AreaDashboardClient
      config={WORKSPACE_AREAS.goals}
      subjects={items}
      showGoalsOnly
    />
  );
}
