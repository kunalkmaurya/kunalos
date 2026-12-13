import { ArchiveClient } from "@/components/archive/ArchiveClient";
import { requirePageUser } from "@/lib/current-user";
import { listSubjects } from "@/services/subjects.service";

export default async function ArchivePage() {
  const user = await requirePageUser("/archive");
  const { items } = await listSubjects(user.appUserId, {
    archived: true,
    limit: 100,
  });
  return <ArchiveClient initial={items} />;
}
