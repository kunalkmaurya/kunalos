import { notFound } from "next/navigation";
import { Suspense } from "react";
import AppLoading from "@/app/(app)/loading";
import { TopicDetailClient } from "@/components/topic/TopicDetailClient";
import { ApiError } from "@/lib/api-error";
import { requirePageUser } from "@/lib/current-user";
import { assertUuid } from "@/lib/validation";
import { listTags } from "@/services/p1.service";
import { listQuestions } from "@/services/questions.service";
import { getTopicDetail } from "@/services/topics.service";

async function TopicDetailLoader({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  const user = await requirePageUser(`/topics/${topicId}`);

  let detail;
  let allTags;
  let questions;
  try {
    assertUuid(topicId, "topicId");
    [detail, allTags, questions] = await Promise.all([
      getTopicDetail(user.appUserId, topicId),
      listTags(user.appUserId),
      listQuestions(user.appUserId, topicId),
    ]);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
      notFound();
    }
    throw err;
  }

  return <TopicDetailClient initial={{ ...detail, questions }} allTags={allTags} />;
}

export default function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  return (
    <Suspense fallback={<AppLoading />}>
      <TopicDetailLoader params={params} />
    </Suspense>
  );
}
