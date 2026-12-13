"use client";

import Link from "next/link";
import type { LinkedTopicTaskDto } from "@/services/todos.service";

export function TopicTasksList({
  tasks,
  busyId,
  onToggle,
}: {
  tasks: LinkedTopicTaskDto[];
  busyId: string | null;
  onToggle: (task: LinkedTopicTaskDto) => void;
}) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">
        No topic tasks yet.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[#e0e0e0] rounded-md border border-[#e0e0e0] bg-white">
      {tasks.map((task) => (
        <li key={task.id} className="flex items-center justify-between gap-3 px-4 py-3">
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={task.isDone}
              disabled={busyId === task.id}
              onChange={() => onToggle(task)}
              className="h-4 w-4 shrink-0 rounded border-[#8d8d8d] accent-[#0f62fe]"
            />
            <span
              className={`truncate text-sm ${
                task.isDone ? "text-[#8d8d8d] line-through" : "font-medium text-[#161616]"
              }`}
            >
              {task.title}
            </span>
          </label>
          <Link href={`/topics/${task.topicId}`} className="shrink-0 text-xs text-[#0f62fe] hover:underline">
            {task.subjectTitle} · {task.topicTitle}
          </Link>
        </li>
      ))}
    </ul>
  );
}
