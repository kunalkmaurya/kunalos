import { SubjectsListClient } from "@/components/subjects/SubjectsListClient";
import { requirePageUser } from "@/lib/current-user";
import { listSubjects } from "@/services/subjects.service";

export default async function SubjectsPage() {
  const user = await requirePageUser("/subjects");
  const { items } = await listSubjects(user.appUserId, {
    archived: false,
    limit: 100,
  });
  return <SubjectsListClient initial={items} />;
}
