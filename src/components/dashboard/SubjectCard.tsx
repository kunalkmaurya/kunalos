import Link from "next/link";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { SubjectDto } from "@/types/domain";

export function SubjectCard({ subject }: { subject: SubjectDto }) {
  return (
    <Link
      href={`/subjects/${subject.id}`}
      className="flex flex-col justify-between rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs transition-colors hover:border-[#0f62fe]"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-[#161616]">
            {subject.title}
          </h3>
          {subject.isBookmarked ? (
            <span className="text-xs font-medium text-[#0f62fe]" title="Bookmarked">
              ★
            </span>
          ) : null}
        </div>
        {subject.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#525252]">
            {subject.description}
          </p>
        ) : null}
        {subject.goal ? (
          <p className="mt-2 border-l-2 border-[#0f62fe] pl-2 text-xs text-[#161616]">
            Goal: {subject.goal}
            {subject.targetDate ? ` (${subject.targetDate})` : ""}
          </p>
        ) : null}
      </div>
      <div className="mt-4">
        <ProgressBar progress={subject.progress} />
      </div>
    </Link>
  );
}
