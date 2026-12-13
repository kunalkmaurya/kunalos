"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { SectionDto } from "@/types/domain";

export function SectionHeader({
  section,
  index,
  totalSections,
  readOnly,
  collapsed,
  onToggleCollapse,
  onRename,
  onMove,
  onDelete,
}: {
  section: SectionDto;
  index: number;
  totalSections: number;
  readOnly: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onRename: (sectionId: string, title: string) => Promise<void>;
  onMove: (index: number, delta: -1 | 1) => Promise<void>;
  onDelete: (section: SectionDto) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(section.title);

  async function handleRename(e: FormEvent) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    await onRename(section.id, draftTitle.trim());
    setEditing(false);
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-[220px] flex-1">
        {editing ? (
          <form onSubmit={handleRename} className="flex gap-2">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              aria-label="Section title"
              className="h-9 border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm"
            />
            <button type="submit" className="h-9 bg-[#0f62fe] px-3 text-xs font-medium text-white">
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-9 border border-[#c6c6c6] px-3 text-xs"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={!collapsed}
              aria-label={collapsed ? `Expand ${section.title}` : `Collapse ${section.title}`}
              className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[#525252] transition-colors hover:bg-[#f4f4f4] hover:text-[#161616]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <h2 className="text-lg font-semibold text-[#161616]">{section.title}</h2>
          </div>
        )}
        <div className="mt-2 max-w-xs">
          <ProgressBar progress={section.progress} />
        </div>
      </div>

      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setDraftTitle(section.title);
              setEditing(true);
            }}
            className="border border-[#c6c6c6] px-2.5 py-1 text-xs hover:bg-[#f4f4f4]"
          >
            Rename
          </button>
          <button
            type="button"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            aria-label={`Move section ${section.title} up`}
            className="border border-[#c6c6c6] px-2.5 py-1 text-xs disabled:opacity-40"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(index, 1)}
            disabled={index === totalSections - 1}
            aria-label={`Move section ${section.title} down`}
            className="border border-[#c6c6c6] px-2.5 py-1 text-xs disabled:opacity-40"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => onDelete(section)}
            className="border border-[#da1e28] px-2.5 py-1 text-xs text-[#da1e28] hover:bg-[#fff1f1]"
          >
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}
