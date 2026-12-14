"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useState } from "react";
import { TodoAddForm } from "@/components/todos/TodoAddForm";
import type { TodoPageView } from "@/components/todos/todo-period";
import type { TodoDto } from "@/services/todos.service";

export function TodoPageHeader({ view, defaultDueDate, formKey, categories, onCreated, onError }: {
  view: TodoPageView | null;
  defaultDueDate: string;
  formKey: string;
  categories: string[];
  onCreated: (todo: TodoDto) => void;
  onError: (message: string | null) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const detailsId = useId();
  return (
    <header className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3">
        <div>
          {expanded ? <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">Workspace / Todo</p> : null}
          <h1 className={`${expanded ? "mt-1 text-2xl" : "text-base"} font-semibold tracking-tight text-[#161616]`}>
            {view ? `${view[0].toUpperCase()}${view.slice(1)} Tasks` : "Todo Overview"}
          </h1>
        </div>
        <button type="button" onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded} aria-controls={detailsId}
          className="inline-flex items-center gap-1 rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2 text-xs font-medium text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]">
          {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
          {expanded ? "Hide" : "Show"}
        </button>
      </div>
      <div id={detailsId} hidden={!expanded} className="mt-4 space-y-4">
        <p className="text-sm text-[#525252]">
          {view ? "Focus on tasks due in this period." : "See all your tasks, priorities, due dates, and topic checklists."}
        </p>
        <TodoAddForm key={formKey} defaultDueDate={defaultDueDate} categories={categories} onCreated={onCreated} onError={onError} />
      </div>
    </header>
  );
}
