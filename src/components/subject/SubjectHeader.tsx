"use client";

import Link from "next/link";
import { useState } from "react";
import { SubjectEditForm } from "@/components/subject/SubjectEditForm";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { SubjectDto } from "@/types/domain";

export function SubjectHeader({
  subject,
  onSaveMeta,
  onToggleBookmark,
  onArchiveToggle,
  onRequestDelete,
}: {
  subject: SubjectDto;
  onSaveMeta: (patch: {
    title: string;
    description: string | null;
    goal: string | null;
    targetDate: string | null;
  }) => Promise<void>;
  onToggleBookmark: () => Promise<void>;
  onArchiveToggle: () => Promise<void>;
  onRequestDelete: () => void;
}) {
  const readOnly = Boolean(subject.archivedAt);
  const [editing, setEditing] = useState(false);

  return (
    <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252]">
        <Link href="/" className="text-[#0f62fe] hover:underline">
          ← Dashboard
        </Link>
        {readOnly ? (
          <span className="bg-[#fcf4d6] px-2.5 py-0.5 font-medium text-[#8e6a00]">
            Archived (read-only)
          </span>
        ) : null}
      </div>

      {editing ? (
        <SubjectEditForm
          subject={subject}
          onSave={async (patch) => {
            await onSaveMeta(patch);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-[240px] flex-1">
            <h1 className="text-2xl font-normal tracking-tight text-[#161616]">
              {subject.title}
            </h1>
            {subject.description ? (
              <p className="mt-2 text-sm text-[#525252]">{subject.description}</p>
            ) : null}
            {subject.goal ? (
              <p className="mt-2 border-l-2 border-[#0f62fe] pl-3 text-xs text-[#161616]">
                Goal: {subject.goal}
                {subject.targetDate ? ` · Target: ${subject.targetDate}` : ""}
              </p>
            ) : null}
            <div className="mt-4 max-w-md">
              <ProgressBar progress={subject.progress} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleBookmark}
              className="border border-[#c6c6c6] px-3 py-1.5 text-xs hover:bg-[#f4f4f4]"
            >
              {subject.isBookmarked ? "★ Bookmarked" : "☆ Bookmark"}
            </button>
            {!readOnly ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="border border-[#c6c6c6] px-3 py-1.5 text-xs hover:bg-[#f4f4f4]"
              >
                Edit details
              </button>
            ) : null}
            <button
              type="button"
              onClick={onArchiveToggle}
              className="border border-[#c6c6c6] px-3 py-1.5 text-xs hover:bg-[#f4f4f4]"
            >
              {readOnly ? "Restore" : "Archive"}
            </button>
            <button
              type="button"
              onClick={onRequestDelete}
              className="border border-[#da1e28] px-3 py-1.5 text-xs text-[#da1e28] hover:bg-[#fff1f1]"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
