import { DataTransferClient } from "@/components/settings/DataTransferClient";
import { requirePageUser } from "@/lib/current-user";

export default async function SettingsDataPage() {
  const user = await requirePageUser("/settings/data");
  return (
    <DataTransferClient
      email={user.email}
      emailVerified={user.emailVerified}
    />
  );
}
