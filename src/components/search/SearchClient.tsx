"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiListFetch } from "@/lib/api-client";
import type { SearchResultDto } from "@/types/domain";

export function SearchClient() {
  const [query, setQuery] = useState("");
  const [archived, setArchived] = useState<"all" | "false" | "true">("all");
  const [results, setResults] = useState<SearchResultDto[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runSearch(cursor?: string | null) {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        q: query.trim(),
        archived,
        limit: "20",
      });
      if (cursor) params.set("cursor", cursor);
      const res = await apiListFetch<SearchResultDto>(`/api/v1/search?${params}`);
      setResults((prev) => (cursor ? [...prev, ...res.data] : res.data));
      setNextCursor(res.page.nextCursor);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(null);
  }

  return (
    <div className="w-full space-y-6">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-semibold tracking-tight">Search</h1>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2">
          <input
            type="search"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, sections, topics, or notes..."
            aria-label="Search query"
            className="h-10 min-w-[220px] flex-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm"
          />
          <select
            aria-label="Archive filter"
            value={archived}
            onChange={(e) => setArchived(e.target.value as "all" | "false" | "true")}
            className="h-10 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-xs"
          >
            <option value="all">All content</option>
            <option value="false">Active only</option>
            <option value="true">Archived only</option>
          </select>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-10 rounded-[3px] bg-[#0f62fe] px-5 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
      </div>

      {error ? (
        <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}

      {searched ? (
        <div className="border border-[#e0e0e0] bg-white">
          {results.length === 0 ? (
            <p className="p-6 text-sm text-[#525252]">
              No matches found for &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-[#e0e0e0]">
              {results.map((r) => (
                <li key={`${r.type}:${r.id}`} className="p-5 hover:bg-[#f4f4f4]/60">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525252]">
                    <span className="bg-[#e0e0e0] px-2 py-0.5 font-mono uppercase text-[#161616]">
                      {r.type}
                    </span>
                    <span>{r.subject.title}</span>
                    {r.section ? <span>/ {r.section.title}</span> : null}
                    {r.isArchived ? (
                      <span className="bg-[#fcf4d6] px-2 py-0.5 text-[#8e6a00]">
                        Archived
                      </span>
                    ) : null}
                  </div>
                  <Link
                    href={r.url}
                    className="mt-1.5 block text-base font-semibold text-[#0f62fe] hover:underline"
                  >
                    {r.title}
                  </Link>
                  {r.excerpt ? (
                    <p className="mt-1 text-xs leading-5 text-[#525252]">
                      {r.excerpt}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {nextCursor ? (
            <div className="border-t border-[#e0e0e0] p-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => void runSearch(nextCursor)}
                className="border border-[#8d8d8d] px-4 py-2 text-xs font-medium hover:bg-[#f4f4f4]"
              >
                Load more results
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
