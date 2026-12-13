"use client";

import Link from "next/link";
import { PriorityTag, StatusTag } from "@/components/ui/StatusTag";
import type { SectionDto, TopicDto, TopicStatus } from "@/types/domain";

export function TopicRow({
  topic,
  index,
  total,
  readOnly,
  sections,
  onStatusChange,
  onMoveOrder,
  onMoveSection,
  onDelete,
}: {
  topic: TopicDto;
  index: number;
  total: number;
  readOnly: boolean;
  sections: SectionDto[];
  onStatusChange: (topicId: string, status: TopicStatus) => void;
  onMoveOrder: (index: number, delta: -1 | 1) => void;
  onMoveSection: (topicId: string, targetSectionId: string) => void;
  onDelete: (topic: TopicDto) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 pl-3 pr-2 hover:bg-[#f4f4f4]/60">
      <div className="min-w-[200px] flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/topics/${topic.id}`}
            className="text-sm font-medium text-[#161616] hover:text-[#0f62fe]"
          >
            {topic.title}
          </Link>
          <StatusTag status={topic.status} />
          {topic.priority !== "normal" ? (
            <PriorityTag priority={topic.priority} />
          ) : null}
          {topic.tags?.map((tg) => (
            <span
              key={tg.id}
              className="border border-[#c6c6c6] bg-[#f4f4f4] px-1.5 py-0.5 text-[11px] text-[#525252]"
            >
              {tg.name}
            </span>
          ))}
        </div>
      </div>

      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Status for ${topic.title}`}
            value={topic.status}
            onChange={(e) =>
              onStatusChange(topic.id, e.target.value as TopicStatus)
            }
            className="h-8 border-b border-[#8d8d8d] bg-[#f4f4f4] px-2 text-xs"
          >
            <option value="not_started">Not started</option>
            <option value="learning">Learning</option>
            <option value="reviewing">Reviewing</option>
            <option value="completed">Completed</option>
          </select>

          {sections.length > 1 ? (
            <select
              aria-label={`Move ${topic.title} to section`}
              value={topic.sectionId}
              onChange={(e) => onMoveSection(topic.id, e.target.value)}
              className="h-8 border-b border-[#8d8d8d] bg-[#f4f4f4] px-2 text-xs"
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  Move → {s.title}
                </option>
              ))}
            </select>
          ) : null}

          <button
            type="button"
            onClick={() => onMoveOrder(index, -1)}
            disabled={index === 0}
            aria-label={`Move ${topic.title} up`}
            className="border border-[#c6c6c6] px-2 py-1 text-xs disabled:opacity-40"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMoveOrder(index, 1)}
            disabled={index === total - 1}
            aria-label={`Move ${topic.title} down`}
            className="border border-[#c6c6c6] px-2 py-1 text-xs disabled:opacity-40"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => onDelete(topic)}
            aria-label={`Delete ${topic.title}`}
            className="border border-[#da1e28] px-2 py-1 text-xs text-[#da1e28] hover:bg-[#fff1f1]"
          >
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}
