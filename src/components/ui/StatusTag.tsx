import type { TopicPriority, TopicStatus } from "@/types/domain";

const STATUS_STYLES: Record<TopicStatus, { label: string; cls: string }> = {
  not_started: {
    label: "Not started",
    cls: "bg-[#e0e0e0] text-[#161616]",
  },
  learning: {
    label: "In progress",
    cls: "bg-[#d0e2ff] text-[#0043ce]",
  },
  reviewing: {
    label: "Reviewing",
    cls: "bg-[#fcf4d6] text-[#8e6a00]",
  },
  completed: {
    label: "Completed",
    cls: "bg-[#defbe6] text-[#0e6027]",
  },
};

const PRIORITY_STYLES: Record<TopicPriority, { label: string; cls: string }> = {
  low: { label: "Low", cls: "bg-[#f4f4f4] text-[#525252] border border-[#c6c6c6]" },
  normal: { label: "Normal", cls: "bg-[#f4f4f4] text-[#161616] border border-[#c6c6c6]" },
  high: { label: "High", cls: "bg-[#ffd7d9] text-[#a2191f]" },
};

export function StatusTag({ status }: { status: TopicStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${s.cls}`}
    >
      {s.label}
    </span>
  );
}

export function PriorityTag({ priority }: { priority: TopicPriority }) {
  const p = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${p.cls}`}
    >
      {p.label}
    </span>
  );
}
