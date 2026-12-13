import { Suspense } from "react";
import { ContentDashboardClient } from "@/components/content/ContentDashboardClient";
import { requirePageUser } from "@/lib/current-user";
import { getContentDashboard } from "@/services/content.service";

async function ContentDashboardDataLoader() {
  const user = await requirePageUser("/content");
  const data = await getContentDashboard(user.appUserId);
  return <ContentDashboardClient data={data} />;
}

export default function ContentDashboardPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#525252]">Loading content dashboard...</div>}>
      <ContentDashboardDataLoader />
    </Suspense>
  );
}
