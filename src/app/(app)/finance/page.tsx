import { AreaDashboardClient } from "@/components/workspace/AreaDashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { WORKSPACE_AREAS } from "@/lib/workspace-areas";
import { listSubjects } from "@/services/subjects.service";

export default async function FinanceDashboardPage() {
  const user = await requirePageUser("/finance");
  const { items } = await listSubjects(user.appUserId, { archived: false, limit: 12 });
  return <AreaDashboardClient config={WORKSPACE_AREAS.finance} subjects={items} />;
}
