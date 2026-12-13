"use client";

import Link from "next/link";
import { useState } from "react";
import type { ContentReferenceItem, ContentTopicItem } from "@/services/content.service";
import type { TopicStatus } from "@/types/domain";

const STAGE_LABEL: Record<TopicStatus, string> = {
  not_started: "Idea",
  learning: "Drafting",
  reviewing: "In Review",
  completed: "Published",
};

const STAGE_CLASS: Record<TopicStatus, string> = {
  not_started: "bg-[#e0e0e0] text-[#161616]",
  learning: "bg-[#edf5ff] text-[#0043ce]",
  reviewing: "bg-[#fcf4d6] text-[#8e6a00]",
  completed: "bg-[#defbe6] text-[#0e6027]",
};

export function ContentTopicList({
  topics,
  emptyMessage,
  showStageFilter = false,
}: {
  topics: ContentTopicItem[];
  emptyMessage: string;
  showStageFilter?: boolean;
}) {
  const [stage, setStage] = useState<"all" | TopicStatus>("all");
  const filtered = stage === "all" ? topics : topics.filter((t) => t.status === stage);

  return (
    <div className="space-y-3">
      {showStageFilter ? (
        <div className="flex flex-wrap gap-1.5">
          {(["all", "not_started", "learning", "reviewing", "completed"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStage(s)}
              className={`rounded-[3px] px-2.5 py-1 text-xs font-medium ${
                stage === s
                  ? "bg-[#161616] text-white"
                  : "border border-[#e0e0e0] bg-white text-[#525252] hover:bg-[#f4f4f4]"
              }`}
            >
              {s === "all" ? "All stages" : STAGE_LABEL[s]}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
          {emptyMessage}
        </p>
      ) : (
        <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
          {filtered.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/topics/${item.id}`}
                    className="truncate text-sm font-semibold text-[#161616] hover:text-[#0f62fe]"
                  >
                    {item.title}
                  </Link>
                  <span className={`rounded-[3px] px-2 py-0.5 text-[11px] font-medium ${STAGE_CLASS[item.status]}`}>
                    {STAGE_LABEL[item.status]}
                  </span>
                  {item.hasNote ? (
                    <span className="rounded-[3px] bg-[#f4f4f4] px-2 py-0.5 text-[11px] text-[#525252]">
                      Has notes
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-[#525252]">
                  {item.subjectTitle} / {item.sectionTitle}
                </p>
                {item.noteExcerpt ? (
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#525252]">{item.noteExcerpt}</p>
                ) : null}
              </div>
              <Link
                href={`/topics/${item.id}`}
                className="shrink-0 rounded-[3px] border border-[#c6c6c6] px-2.5 py-1 text-xs font-medium text-[#161616] hover:bg-[#f4f4f4]"
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ContentReferencesList({ references }: { references: ContentReferenceItem[] }) {
  if (references.length === 0) {
    return (
      <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
        No references saved yet. Add links inside any topic&apos;s Resources panel.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
      {references.map((ref) => (
        <li key={ref.id} className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0 flex-1">
            <a
              href={ref.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-sm font-medium text-[#0f62fe] hover:underline"
            >
              {ref.title}
            </a>
            <p className="mt-0.5 truncate text-xs text-[#525252]">
              {ref.subjectTitle} ·{" "}
              <Link href={`/topics/${ref.topicId}`} className="hover:underline">
                {ref.topicTitle}
              </Link>
            </p>
          </div>
          <Link
            href={`/topics/${ref.topicId}`}
            className="shrink-0 rounded-[3px] border border-[#c6c6c6] px-2.5 py-1 text-xs font-medium text-[#161616] hover:bg-[#f4f4f4]"
          >
            Topic
          </Link>
        </li>
      ))}
    </ul>
  );
}
