import { ProfileClient } from "@/components/profile/ProfileClient";
import { requirePageUser } from "@/lib/current-user";
import { getDashboard } from "@/services/subjects.service";

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const dashboard = await getDashboard(user.appUserId);
  return (
    <ProfileClient
      name={user.name}
      email={user.email}
      emailVerified={user.emailVerified}
      subjectCount={dashboard.subjects.length}
      progress={dashboard.progress}
    />
  );
}
