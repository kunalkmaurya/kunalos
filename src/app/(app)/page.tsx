import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { getDashboard } from "@/services/subjects.service";

export default async function DashboardPage() {
  const user = await requirePageUser("/");
  const dashboard = await getDashboard(user.appUserId);
  return <DashboardClient initial={dashboard} />;
}
