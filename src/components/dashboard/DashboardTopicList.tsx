import Link from "next/link";
import { PriorityTag } from "@/components/ui/StatusTag";
import type { TopicSummaryDto } from "@/types/domain";

export function DashboardTopicList({
  title,
  emptyText,
  topics,
}: {
  title: string;
  emptyText: string;
  topics: TopicSummaryDto[];
}) {
  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#161616]">{title}</h2>
        <span className="rounded-[3px] bg-[#f4f4f4] px-2 py-0.5 font-mono text-xs font-medium text-[#525252]">
          {topics.length}
        </span>
      </div>
      {topics.length === 0 ? (
        <p className="mt-3 text-xs text-[#525252]">{emptyText}</p>
      ) : (
        <ul className="mt-3 divide-y divide-[#e0e0e0]">
          {topics.map((t) => (
            <li key={t.id} className="py-2.5">
              <Link
                href={`/topics/${t.id}`}
                className="flex items-center justify-between gap-2 text-sm font-medium text-[#161616] hover:text-[#0f62fe]"
              >
                <span className="truncate">{t.title}</span>
                <PriorityTag priority={t.priority} />
              </Link>
              <p className="mt-0.5 text-xs text-[#525252]">
                {t.subject.title} / {t.section.title}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
