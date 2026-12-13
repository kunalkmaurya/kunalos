import Link from "next/link";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { DashboardDto } from "@/types/domain";

export function DashboardMetrics({ data }: { data: DashboardDto }) {
  const activeFocusCount =
    data.learningTopics.length + data.reviewingTopics.length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
        <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">
          Overall Progress
        </p>
        <p className="mt-2 text-2xl font-semibold text-[#161616]">
          {data.progress.percent}%
        </p>
        <div className="mt-2">
          <ProgressBar progress={data.progress} label="Completed" />
        </div>
      </div>

      <div className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
        <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">
          Active Subjects
        </p>
        <p className="mt-2 text-2xl font-semibold text-[#161616]">
          {data.subjects.length}
        </p>
        <Link
          href="/subjects"
          className="mt-2 inline-block text-xs font-medium text-[#0f62fe] hover:underline"
        >
          Manage order →
        </Link>
      </div>

      <div className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
        <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">
          Active Focus
        </p>
        <p className="mt-2 text-2xl font-semibold text-[#161616]">
          {activeFocusCount}
        </p>
        <p className="mt-2 text-xs text-[#525252]">
          {data.learningTopics.length} in progress · {data.reviewingTopics.length}{" "}
          reviewing
        </p>
      </div>

      <div className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
        <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">
          Due Reviews
        </p>
        <p className="mt-2 text-2xl font-semibold text-[#161616]">
          {data.dueReviewCount}
        </p>
        <Link
          href="/reviews"
          className="mt-2 inline-block text-xs font-medium text-[#0f62fe] hover:underline"
        >
          {data.dueReviewCount > 0 ? "Open review queue →" : "View queue →"}
        </Link>
      </div>
    </div>
  );
}
