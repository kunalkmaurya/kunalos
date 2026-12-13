"use client";

import { useState, type ChangeEvent } from "react";
import { apiFetch } from "@/lib/api-client";

interface Counts {
  subjects: number;
  sections: number;
  topics: number;
  notes: number;
  resources: number;
  tasks: number;
  tags: number;
}

export function ImportBackupSection() {
  const [bundle, setBundle] = useState<unknown>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setStatus(null);
    setCounts(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await apiFetch<{ counts: Counts }>("/api/v1/import/preview", {
        method: "POST",
        body: JSON.stringify({ bundle: parsed }),
      });
      setBundle(parsed);
      setCounts(res.counts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid import file.");
    }
  }

  async function handleImport() {
    if (!bundle) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await apiFetch<{ imported: Counts }>("/api/v1/import", {
        method: "POST",
        body: JSON.stringify({ mode, bundle }),
      });
      setStatus(
        `Imported ${res.imported.subjects} subject(s), ${res.imported.sections} section(s), ${res.imported.topics} topic(s), and ${res.imported.notes} note(s).`
      );
      setBundle(null);
      setCounts(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
      <h2 className="text-base font-semibold">Import Backup</h2>
      <p className="mt-1 text-sm text-[#525252]">
        Upload a Learning Tracker JSON export to preview counts before applying.
      </p>
      {error ? (
        <div role="alert" className="mt-4 border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
          {error}
        </div>
      ) : null}
      {status ? (
        <div role="status" className="mt-4 border-l-4 border-[#198038] bg-[#defbe6] p-3 text-sm text-[#161616]">
          {status}
        </div>
      ) : null}
      <input
        type="file"
        accept="application/json,.json"
        aria-label="Choose JSON backup file"
        onChange={handleFile}
        className="mt-4 block text-sm"
      />
      {counts ? (
        <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-4 text-sm">
          <p className="font-semibold">Preview</p>
          <p className="mt-1 text-xs text-[#525252]">
            {counts.subjects} subjects · {counts.sections} sections ·{" "}
            {counts.topics} topics · {counts.notes} notes · {counts.resources}{" "}
            resources · {counts.tasks} tasks · {counts.tags} tags
          </p>
          <div className="mt-3 space-y-2 text-xs">
            <label className="flex items-center gap-2">
              <input type="radio" name="importMode" checked={mode === "merge"} onChange={() => setMode("merge")} />
              <span>Merge alongside existing data (recommended)</span>
            </label>
            <label className="flex items-center gap-2 text-[#da1e28]">
              <input type="radio" name="importMode" checked={mode === "replace"} onChange={() => setMode("replace")} />
              <span>Replace all existing subjects and tags</span>
            </label>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleImport()}
            className="mt-4 h-10 bg-[#0f62fe] px-5 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            {busy ? "Importing..." : "Apply import"}
          </button>
        </div>
      ) : null}
    </section>
  );
}
