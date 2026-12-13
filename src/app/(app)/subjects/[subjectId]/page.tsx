import { notFound } from "next/navigation";
import { Suspense } from "react";
import AppLoading from "@/app/(app)/loading";
import { SubjectDetailClient } from "@/components/subject/SubjectDetailClient";
import { ApiError } from "@/lib/api-error";
import { requirePageUser } from "@/lib/current-user";
import { assertUuid } from "@/lib/validation";
import { getSubjectOutline } from "@/services/subjects.service";

async function SubjectDetailLoader({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  const user = await requirePageUser(`/subjects/${subjectId}`);

  let outline;
  try {
    assertUuid(subjectId, "subjectId");
    outline = await getSubjectOutline(user.appUserId, subjectId);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
      notFound();
    }
    throw err;
  }

  return <SubjectDetailClient initial={outline} />;
}

export default function SubjectDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  return (
    <Suspense fallback={<AppLoading />}>
      <SubjectDetailLoader params={params} />
    </Suspense>
  );
}
