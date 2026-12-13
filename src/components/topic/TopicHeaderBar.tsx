"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusTag } from "@/components/ui/StatusTag";
import type { TopicDto, TopicPriority, TopicStatus } from "@/types/domain";

interface TopicHeaderBarProps {
  topic: TopicDto;
  subject: { id: string; title: string; archivedAt: string | null };
  section: { id: string; title: string };
  bookmarked: boolean;
  readOnly: boolean;
  onPatch: (patch: Partial<TopicDto>) => Promise<void>;
  onToggleBookmark: () => Promise<void>;
  onRequestDelete: () => void;
}

export function TopicHeaderBar({
  topic,
  subject,
  section,
  bookmarked,
  readOnly,
  onPatch,
  onToggleBookmark,
  onRequestDelete,
}: TopicHeaderBarProps) {
  const [titleDraft, setTitleDraft] = useState(topic.title);
  const [collapsed, setCollapsed] = useState(true);

  if (collapsed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e0e0e0] bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-sm font-semibold text-[#161616]">{topic.title}</span>
          <StatusTag status={topic.status} />
        </div>
        <button type="button" onClick={() => setCollapsed(false)} aria-expanded={false} className="inline-flex items-center gap-1 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 py-1 text-xs font-medium text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]">
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /><span>Show header</span>
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#525252]">
          <Link href="/" className="font-medium text-[#0f62fe] hover:underline">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/subjects/${subject.id}`} className="font-medium text-[#0f62fe] hover:underline">{subject.title}</Link>
          <span aria-hidden="true">/</span>
          <span>{section.title}</span>
          {readOnly ? (
            <span className="ml-2 rounded-[3px] bg-[#fcf4d6] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#8e6a00]">
              Archived (read-only)
            </span>
          ) : null}
        </nav>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-expanded={true}
          className="inline-flex items-center gap-1 rounded-[3px] border border-[#e0e0e0] px-2.5 py-1 text-xs font-medium text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]"
        >
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hide</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-[240px] flex-1 items-center gap-3">
          <input
            type="text"
            value={titleDraft}
            disabled={readOnly}
            aria-label="Topic title"
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              if (titleDraft.trim() && titleDraft.trim() !== topic.title) {
                void onPatch({ title: titleDraft.trim() });
              }
            }}
            className="w-full rounded-[3px] border border-transparent bg-transparent px-1.5 py-1 text-2xl font-semibold tracking-tight text-[#161616] hover:border-[#e0e0e0] focus:border-[#0f62fe] focus:bg-white focus:outline-none"
          />
          <StatusTag status={topic.status} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Topic status"
            disabled={readOnly}
            value={topic.status}
            onChange={(e) => void onPatch({ status: e.target.value as TopicStatus })}
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs font-medium text-[#161616] focus:border-[#0f62fe]"
          >
            <option value="not_started">Status: Not started</option>
            <option value="learning">Status: In progress</option>
            <option value="reviewing">Status: Reviewing</option>
            <option value="completed">Status: Completed</option>
          </select>
          <select
            aria-label="Topic priority"
            disabled={readOnly}
            value={topic.priority}
            onChange={(e) => void onPatch({ priority: e.target.value as TopicPriority })}
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs font-medium text-[#161616] focus:border-[#0f62fe]"
          >
            <option value="low">Priority: Low</option>
            <option value="normal">Priority: Normal</option>
            <option value="high">Priority: High</option>
          </select>
          <input
            type="date"
            aria-label="Review date"
            disabled={readOnly}
            value={topic.reviewAt ? topic.reviewAt.slice(0, 10) : ""}
            onChange={(e) =>
              void onPatch({ reviewAt: e.target.value ? new Date(`${e.target.value}T09:00:00Z`).toISOString() : null })
            }
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs font-medium text-[#161616] focus:border-[#0f62fe]"
          />
          <button
            type="button"
            onClick={() => void onToggleBookmark()}
            className={`h-9 rounded-[3px] border px-3 text-xs font-medium transition-colors ${
              bookmarked ? "border-[#0f62fe] bg-[#edf5ff] text-[#0043ce]" : "border-[#c6c6c6] bg-white text-[#161616] hover:bg-[#f4f4f4]"
            }`}
          >
            {bookmarked ? "★ Bookmarked" : "☆ Bookmark"}
          </button>
          {!readOnly ? (
            <button
              type="button"
              onClick={onRequestDelete}
              className="h-9 rounded-[3px] border border-[#da1e28] bg-white px-3 text-xs font-medium text-[#da1e28] hover:bg-[#fff1f1]"
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
