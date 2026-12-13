import { AreaDashboardClient } from "@/components/workspace/AreaDashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { WORKSPACE_AREAS } from "@/lib/workspace-areas";
import { listSubjects } from "@/services/subjects.service";

export default async function HealthDashboardPage() {
  const user = await requirePageUser("/health");
  const { items } = await listSubjects(user.appUserId, { archived: false, limit: 12 });
  return <AreaDashboardClient config={WORKSPACE_AREAS.health} subjects={items} />;
}
