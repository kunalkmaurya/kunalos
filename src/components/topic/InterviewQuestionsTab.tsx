"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api-client";
import type { QuestionDifficulty, QuestionDto } from "@/types/domain";

const DIFF_CLS: Record<QuestionDifficulty, string> = {
  easy: "bg-[#defbe6] text-[#198038]",
  medium: "bg-[#fcf4d6] text-[#8e6a00]",
  hard: "bg-[#ffd7d9] text-[#da1e28]",
};

export function InterviewQuestionsTab({
  topicId,
  initial,
  readOnly,
}: {
  topicId: string;
  initial: QuestionDto[];
  readOnly: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("medium");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setError(null);
    try {
      const created = await apiFetch<QuestionDto>(`/api/v1/topics/${topicId}/questions`, {
        method: "POST",
        body: JSON.stringify({ question: question.trim(), answer: answer.trim(), difficulty }),
      });
      setItems((prev) => [...prev, created]);
      setQuestion("");
      setAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add question.");
    }
  }

  async function toggleMastered(q: QuestionDto) {
    try {
      const updated = await apiFetch<QuestionDto>(`/api/v1/questions/${q.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isMastered: !q.isMastered }),
      });
      setItems((prev) => prev.map((x) => (x.id === q.id ? updated : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update question.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/api/v1/questions/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete question.");
    }
  }

  return (
    <div className="space-y-5">
      {!readOnly ? (
        <form onSubmit={handleAdd} className="space-y-3 rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-[#161616]">Add Interview Question</h2>
          {error ? <p role="alert" className="text-xs text-[#da1e28]">{error}</p> : null}
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <input type="text" required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Interview question..." aria-label="Interview question" className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]" />
            <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)} className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 text-xs font-medium">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Reference answer / key talking points (optional)..." aria-label="Reference answer" rows={3} className="w-full rounded-[3px] border border-[#c6c6c6] bg-white p-3 text-sm focus:border-[#0f62fe]" />
          <button type="submit" disabled={!question.trim()} className="h-9 rounded-[3px] bg-[#0f62fe] px-4 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-45">
            Add question
          </button>
        </form>
      ) : null}

      <div className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white shadow-2xs">
        {items.length === 0 ? (
          <p className="p-6 text-sm text-[#525252]">No interview questions added for this topic yet.</p>
        ) : (
          items.map((q, idx) => (
            <div key={q.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#525252]">Q{idx + 1}</span>
                    <span className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase ${DIFF_CLS[q.difficulty]}`}>{q.difficulty}</span>
                    {q.isMastered ? <span className="rounded-[3px] bg-[#defbe6] px-2 py-0.5 text-[11px] font-bold uppercase text-[#198038]">Mastered</span> : null}
                  </div>
                  <p className="text-sm font-semibold text-[#161616]">{q.question}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {q.answer ? (
                    <button type="button" onClick={() => setRevealed((p) => ({ ...p, [q.id]: !p[q.id] }))} className="rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f4f4f4]">
                      {revealed[q.id] ? "Hide answer" : "Show answer"}
                    </button>
                  ) : null}
                  {!readOnly ? (
                    <>
                      <button type="button" onClick={() => void toggleMastered(q)} className="rounded-[3px] border border-[#c6c6c6] bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#f4f4f4]">
                        {q.isMastered ? "Unmark" : "Mark mastered"}
                      </button>
                      <button type="button" onClick={() => void handleDelete(q.id)} className="rounded-[3px] border border-[#da1e28] bg-white px-2.5 py-1 text-xs font-medium text-[#da1e28] hover:bg-[#fff1f1]">
                        Delete
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
              {revealed[q.id] && q.answer ? (
                <div className="mt-3 whitespace-pre-wrap rounded-[3px] border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-xs leading-6 text-[#161616]">
                  {q.answer}
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
