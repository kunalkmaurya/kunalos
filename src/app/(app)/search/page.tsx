import { SearchClient } from "@/components/search/SearchClient";
import { requirePageUser } from "@/lib/current-user";

export default async function SearchPage() {
  await requirePageUser("/search");
  return <SearchClient />;
}
