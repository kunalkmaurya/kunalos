"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ContentHeader } from "@/components/content/ContentHeader";
import { ContentReferencesList, ContentTopicList } from "@/components/content/ContentViews";
import { SubjectCard } from "@/components/dashboard/SubjectCard";
import type { ContentDashboardData } from "@/services/content.service";

const TABS = [
  { key: "overview", href: "/content", label: "Overview" },
  { key: "pipeline", href: "/content?view=pipeline", label: "Pipeline" },
  { key: "drafts", href: "/content?view=drafts", label: "Drafts & Notes" },
  { key: "references", href: "/content?view=references", label: "References" },
] as const;

export function ContentDashboardClient({ data }: { data: ContentDashboardData }) {
  const searchParams = useSearchParams();
  const activeView = searchParams.get("view") || "overview";
  const [error, setError] = useState<string | null>(null);

  const metricCards = [
    { label: "Topics & Ideas", value: data.metrics.totalTopics, hint: "Across active subjects" },
    { label: "With Notes", value: data.metrics.withNotes, hint: "Markdown drafts" },
    { label: "In Pipeline", value: data.metrics.inPipeline, hint: "Drafting & in review" },
    { label: "Published", value: data.metrics.published, hint: `${data.metrics.totalResources} references` },
  ];

  const draftsOnly = data.topics.filter((t) => t.hasNote);

  return (
    <div className="w-full space-y-6">
      <ContentHeader onError={setError} />

      {error ? (
        <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((m) => (
          <div key={m.label} className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium uppercase tracking-wide text-[#525252]">{m.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#161616]">{m.value}</p>
            <p className="mt-1 text-xs text-[#525252]">{m.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#e0e0e0]">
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

      {activeView === "pipeline" ? (
        <ContentTopicList topics={data.topics} showStageFilter emptyMessage="No topics in this stage yet." />
      ) : activeView === "drafts" ? (
        <ContentTopicList
          topics={draftsOnly}
          emptyMessage="No Markdown drafts yet. Open any topic to start writing notes."
        />
      ) : activeView === "references" ? (
        <ContentReferencesList references={data.references} />
      ) : (
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#161616]">Recent Drafts & Topics</h2>
              <Link href="/content?view=pipeline" className="text-xs font-medium text-[#0f62fe] hover:underline">
                View pipeline →
              </Link>
            </div>
            <ContentTopicList
              topics={data.topics.slice(0, 6)}
              emptyMessage="No topics yet. Create a subject above to start drafting."
            />
          </section>

          {data.subjects.length > 0 ? (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#161616]">Active Subjects</h2>
                <Link href="/subjects" className="text-xs font-medium text-[#0f62fe] hover:underline">
                  View all →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.subjects.map((sub) => (
                  <SubjectCard key={sub.id} subject={sub} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
