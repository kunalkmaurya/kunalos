"use client";

import Link from "next/link";
import type { TopicPriority } from "@/types/domain";

const TABS = [
  { key: "overview", href: "/todos", label: "All Todos" },
  { key: "board", href: "/todos?view=board", label: "Board" },
  { key: "pending", href: "/todos?view=pending", label: "Pending" },
  { key: "completed", href: "/todos?view=completed", label: "Completed" },
  { key: "topic-tasks", href: "/todos?view=topic-tasks", label: "Topic Tasks" },
] as const;

export function TodosFilterBar({
  activeView,
  priorityFilter,
  onPriorityChange,
}: {
  activeView: string;
  priorityFilter: "all" | TopicPriority;
  onPriorityChange: (p: "all" | TopicPriority) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e0e0e0]">
      <div className="flex flex-wrap gap-1">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
              activeView === tab.key
                ? "border-[#0f62fe] text-[#0f62fe]"
                : "border-transparent text-[#525252] hover:text-[#161616]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
      {activeView !== "topic-tasks" ? (
        <div className="flex gap-1 pb-1.5">
          {(["all", "high", "normal", "low"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPriorityChange(p)}
              className={`rounded-[3px] px-2 py-1 text-[11px] font-medium capitalize ${
                priorityFilter === p
                  ? "bg-[#161616] text-white"
                  : "border border-[#e0e0e0] bg-white text-[#525252]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
