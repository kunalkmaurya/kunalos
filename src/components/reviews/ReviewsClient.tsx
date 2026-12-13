"use client";

import Link from "next/link";
import { useState } from "react";
import { PriorityTag, StatusTag } from "@/components/ui/StatusTag";
import { apiFetch } from "@/lib/api-client";
import type { TopicSummaryDto } from "@/types/domain";

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export function ReviewsClient({ initial }: { initial: TopicSummaryDto[] }) {
  const [topics, setTopics] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  async function clearReview(topicId: string) {
    setError(null);
    try {
      await apiFetch(`/api/v1/topics/${topicId}`, {
        method: "PATCH",
        body: JSON.stringify({ reviewAt: null }),
      });
      setTopics((prev) => prev.filter((t) => t.id !== topicId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear review.");
    }
  }

  async function reschedule(topicId: string, days: number) {
    setError(null);
    const nextDate = addDaysIso(days);
    try {
      await apiFetch(`/api/v1/topics/${topicId}`, {
        method: "PATCH",
        body: JSON.stringify({ reviewAt: nextDate }),
      });
      setTopics((prev) => prev.filter((t) => t.id !== topicId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reschedule.");
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-semibold tracking-tight">Review Queue</h1>
        <p className="mt-1 text-sm text-[#525252]">
          Due and overdue topics across your active subjects.
        </p>
      </div>

      {error ? (
        <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      <div className="divide-y divide-[#e0e0e0] border border-[#e0e0e0] bg-white">
        {topics.length === 0 ? (
          <p className="p-6 text-sm text-[#525252]">
            No reviews due right now. Schedule a review date on any topic page.
          </p>
        ) : (
          topics.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/topics/${t.id}`}
                    className="text-base font-semibold text-[#0f62fe] hover:underline"
                  >
                    {t.title}
                  </Link>
                  <StatusTag status={t.status} />
                  <PriorityTag priority={t.priority} />
                </div>
                <p className="mt-1 text-xs text-[#525252]">
                  {t.subject.title} / {t.section.title} · Due{" "}
                  {t.reviewAt ? t.reviewAt.slice(0, 10) : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void reschedule(t.id, 7)}
                  className="border border-[#c6c6c6] px-3 py-1.5 text-xs hover:bg-[#f4f4f4]"
                >
                  +7 days
                </button>
                <button
                  type="button"
                  onClick={() => void clearReview(t.id)}
                  className="bg-[#0f62fe] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0353e9]"
                >
                  Mark reviewed
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
