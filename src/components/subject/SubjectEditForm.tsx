"use client";

import { useState, type FormEvent } from "react";
import type { SubjectDto } from "@/types/domain";

export function SubjectEditForm({
  subject,
  onSave,
  onCancel,
}: {
  subject: SubjectDto;
  onSave: (patch: {
    title: string;
    description: string | null;
    goal: string | null;
    targetDate: string | null;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(subject.title);
  const [description, setDescription] = useState(subject.description ?? "");
  const [goal, setGoal] = useState(subject.goal ?? "");
  const [targetDate, setTargetDate] = useState(subject.targetDate ?? "");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave({
      title: title.trim(),
      description: description.trim() || null,
      goal: goal.trim() || null,
      targetDate: targetDate || null,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <input
        type="text"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Subject title"
        className="h-10 w-full border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-base font-semibold"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        aria-label="Subject description"
        rows={2}
        className="w-full border-b border-[#8d8d8d] bg-[#f4f4f4] p-3 text-sm"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Learning goal (optional)"
          aria-label="Learning goal"
          className="h-10 border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm"
        />
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          aria-label="Target date"
          className="h-10 border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm"
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="h-9 bg-[#0f62fe] px-4 text-xs font-medium text-white">
          Save details
        </button>
        <button type="button" onClick={onCancel} className="h-9 border border-[#c6c6c6] px-4 text-xs">
          Cancel
        </button>
      </div>
    </form>
  );
}
