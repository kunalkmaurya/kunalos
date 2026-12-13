import { ReviewsClient } from "@/components/reviews/ReviewsClient";
import { requirePageUser } from "@/lib/current-user";
import { listDueReviews } from "@/services/topics.service";

export default async function ReviewsPage() {
  const user = await requirePageUser("/reviews");
  const { items } = await listDueReviews(user.appUserId, { limit: 100 });
  return <ReviewsClient initial={items} />;
}
