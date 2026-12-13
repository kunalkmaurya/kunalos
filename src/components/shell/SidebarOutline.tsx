"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { subscribeOutlineChanged } from "@/lib/outline-events";
import type { SectionDto, SubjectDto, TopicDto, TopicStatus } from "@/types/domain";

type Outline = {
  subject: SubjectDto;
  sections: Array<SectionDto & { topics: TopicDto[] }>;
};

const STATUS_DOT: Record<TopicStatus, string> = {
  not_started: "bg-[#8d8d8d]",
  learning: "bg-[#0f62fe]",
  reviewing: "bg-[#b28600]",
  completed: "bg-[#198038]",
};

export function SidebarOutline({ open }: { open: boolean }) {
  const pathname = usePathname();
  const [outline, setOutline] = useState<Outline | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const subjectMatch = /^\/subjects\/([0-9a-f-]{36})/.exec(pathname);
  const topicMatch = /^\/topics\/([0-9a-f-]{36})/.exec(pathname);
  const activeSubjectId = subjectMatch?.[1] ?? null;
  const activeTopicId = topicMatch?.[1] ?? null;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        let targetSubjectId = activeSubjectId;
        if (!targetSubjectId && activeTopicId) {
          const detail = await apiFetch<{ subject: { id: string } }>(`/api/v1/topics/${activeTopicId}`);
          targetSubjectId = detail.subject.id;
        }
        if (!targetSubjectId) {
          if (!cancelled) setOutline(null);
          return;
        }
        const data = await apiFetch<Outline>(`/api/v1/subjects/${targetSubjectId}/outline`);
        if (!cancelled) setOutline(data);
      } catch {
        if (!cancelled) setOutline(null);
      }
    }

    void load();
    const unsubscribe = subscribeOutlineChanged(() => { void load(); });
    return () => { cancelled = true; unsubscribe(); };
  }, [activeSubjectId, activeTopicId]);
  if (!outline || (!activeSubjectId && !activeTopicId)) return null;
  return (
    <div
      aria-hidden={!open}
      inert={!open || undefined}
      className={`sticky top-12 h-[calc(100dvh-3rem)] shrink-0 overflow-hidden transition-[width,opacity] duration-250 ease-out motion-reduce:transition-none ${
        open ? "w-64 opacity-100" : "pointer-events-none w-0 opacity-0"
      }`}
    >
      <aside
        id="subject-sidenav"
        aria-label="Subject outline"
        className={`h-full w-64 overflow-y-auto overscroll-contain border-r border-[#e0e0e0] bg-white px-3 py-3 transition-transform duration-250 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#e0e0e0] pb-2.5">
          <Link
            href={`/subjects/${outline.subject.id}`}
            className="min-w-0 truncate text-xs font-semibold text-[#161616] hover:text-[#0f62fe]"
            title={outline.subject.title}
          >
            {outline.subject.title}
          </Link>
          <span className="shrink-0 font-mono text-[11px] text-[#525252]">
            {outline.subject.progress.completed}/{outline.subject.progress.total}
          </span>
        </div>

        <div className="mt-2.5 space-y-2">
          {outline.sections.map((sec) => {
            const isCollapsed = Boolean(collapsed[sec.id]);
            return (
              <div key={sec.id}>
                <button
                  type="button"
                  onClick={() => setCollapsed((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1.5 text-left text-xs font-semibold text-[#161616] hover:bg-[#f4f4f4]"
                >
                  <span className="truncate">{sec.title}</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#525252]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#525252]" aria-hidden="true" />
                  )}
                </button>

                {!isCollapsed && sec.topics.length > 0 ? (
                  <ul className="mt-1 pl-1">
                    {sec.topics.map((topic, idx) => {
                      const isActive = topic.id === activeTopicId;
                      const isLast = idx === sec.topics.length - 1;
                      return (
                        <li key={topic.id} className="relative pb-1 pl-5">
                          {!isLast ? (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0 left-1.5 top-0 w-px bg-[#e0e0e0]"
                            />
                          ) : null}
                          <span
                            aria-hidden="true"
                            className={`absolute left-1.5 top-0 h-4 w-3 rounded-bl-lg border-b border-l ${
                              isActive ? "border-[#0f62fe]" : "border-[#c6c6c6]"
                            }`}
                          />
                          <Link
                            href={`/topics/${topic.id}`}
                            className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                              isActive
                                ? "bg-[#edf5ff] font-semibold text-[#0f62fe]"
                                : "text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]"
                            }`}
                          >
                            <span className="truncate">{topic.title}</span>
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[topic.status]}`}
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
