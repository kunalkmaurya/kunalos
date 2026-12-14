"use client";

import { Columns3, List } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MonthTaskRow } from "@/components/todos/MonthTaskRow";
import { TodoKanbanBoard } from "@/components/todos/TodoKanbanBoard";
import { monthTasks, monthWeeks, shiftMonth } from "@/components/todos/month-utils";
import { groupTodosByCategory } from "@/components/todos/todo-categories";
import type { TodoDto, TodoStatus } from "@/services/todos.service";

export function MonthDashboard({ month, todos, busyId, onToggle, onMove, onUpdate, onDelete }: {
  month: string;
  todos: TodoDto[];
  busyId: string | null;
  onToggle: (todo: TodoDto) => void;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onUpdate: (todo: TodoDto, body: { title?: string; dueDate?: string; priority?: TodoDto["priority"]; category?: string }) => Promise<boolean>;
  onDelete: (id: string) => void;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [layout, setLayout] = useState<"list" | "board">("list");
  const [selectedCategory, setSelectedCategory] = useState("");
  const monthItems = monthTasks(todos, month);
  const categories = groupTodosByCategory(monthItems);
  const activeCategory = !selectedCategory || categories.some((group) => group.label.toLocaleLowerCase() === selectedCategory)
    ? selectedCategory : "";
  const tasks = !activeCategory ? monthItems
    : monthItems.filter((task) => task.category.trim().toLocaleLowerCase() === activeCategory);
  const visible = tasks.filter((task) => filter === "all" || (filter === "done" ? task.isDone : !task.isDone));
  const completed = tasks.filter((task) => task.isDone).length;
  const open = tasks.length - completed;
  const high = tasks.filter((task) => !task.isDone && task.priority === "high").length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const [year, number] = month.split("-").map(Number);
  const label = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(new Date(year, number - 1, 1));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e0e0e0] bg-white p-4">
        <div><h2 className="text-base font-semibold text-[#161616]">{label}</h2><p className="text-xs text-[#525252]">Manage tasks due this month</p></div>
        <div className="flex items-center gap-2">
          <input type="month" aria-label="Select month" value={month}
            onChange={(event) => { if (event.target.value) router.push(`/todos?view=month&month=${event.target.value}`); }}
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2 text-xs text-[#161616]" />
          <Link href={`/todos?view=month&month=${shiftMonth(month, -1)}`} aria-label="Previous month" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-sm text-[#161616]">←</Link>
          <Link href="/todos?view=month" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-xs text-[#0f62fe]">This month</Link>
          <Link href={`/todos?view=month&month=${shiftMonth(month, 1)}`} aria-label="Next month" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-sm text-[#161616]">→</Link>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[{ label: "Total", value: tasks.length }, { label: "Open", value: open }, { label: "Completed", value: completed }, { label: "High priority", value: high }].map((item) => (
          <div key={item.label} className="rounded-md border border-[#e0e0e0] bg-white p-4"><p className="text-xs text-[#525252]">{item.label}</p><p className="mt-1 text-2xl font-semibold text-[#161616]">{item.value}</p></div>
        ))}
      </div>
      <div className="rounded-md border border-[#e0e0e0] bg-white p-4">
        <div className="flex justify-between text-sm"><span>Month progress</span><span>{progress}%</span></div>
        <div className="mt-2 h-2 rounded-full bg-[#f4f4f4]"><div className="h-2 rounded-full bg-[#0f62fe]" style={{ width: `${progress}%` }} /></div>
      </div>
      <nav aria-label="Monthly task categories" className="flex gap-1 overflow-x-auto border-b border-[#e0e0e0]">
        {[{ label: "All", count: monthItems.length, key: "" }, ...categories.map((group) => ({
          label: group.label, count: group.todos.length, key: group.label.toLocaleLowerCase(),
        }))].map((item) => (
          <button key={item.key} type="button" onClick={() => setSelectedCategory(item.key)}
            aria-pressed={activeCategory === item.key}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${activeCategory === item.key
              ? "border-[#0f62fe] text-[#0f62fe]" : "border-transparent text-[#525252] hover:text-[#161616]"}`}>
            {item.label} <span className="ml-1 text-xs">{item.count}</span>
          </button>
        ))}
      </nav>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#161616]">{layout === "list" ? "Tasks by week" : "Task board"}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex overflow-hidden rounded-[3px] border border-[#c6c6c6] bg-white" aria-label="Task view">
              {(["list", "board"] as const).map((value) => (
                <button key={value} type="button" onClick={() => setLayout(value)} aria-pressed={layout === value}
                  aria-label={`${value === "list" ? "List" : "Board"} view`} title={`${value === "list" ? "List" : "Board"} view`}
                  className={`flex h-9 w-9 items-center justify-center ${value === "board" ? "border-l border-[#c6c6c6]" : ""} ${layout === value ? "bg-[#0f62fe] text-white" : "bg-white text-[#525252] hover:text-[#161616]"}`}>
                  {value === "list" ? <List className="h-4 w-4" aria-hidden="true" /> : <Columns3 className="h-4 w-4" aria-hidden="true" />}
                </button>
              ))}
            </div>
            <div className="flex gap-1" aria-label="Task status filter">{(["all", "open", "done"] as const).map((value) => (
            <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}
              className={`rounded-[3px] px-3 py-1.5 text-xs capitalize ${filter === value ? "bg-[#161616] text-white" : "border border-[#e0e0e0] bg-white text-[#525252]"}`}>{value}</button>
            ))}</div>
          </div>
        </div>
        {visible.length === 0 ? <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">{tasks.length ? "No tasks match this filter." : "No tasks due this month. Add one above to start planning."}</p> : null}
        {visible.length > 0 && layout === "board" ? (
          <div className="space-y-5">{(activeCategory ? [{ label: "", todos: visible }] : groupTodosByCategory(visible)).map((group) => (
            <section key={group.label || activeCategory} className="space-y-2">
              {!activeCategory ? <h3 className="text-base font-semibold text-[#161616]">{group.label}</h3> : null}
              <TodoKanbanBoard todos={group.todos} busyId={busyId} onMove={onMove} onDelete={onDelete} />
            </section>
          ))}</div>
        ) : null}
        {layout === "list" ? monthWeeks(month, visible).filter((week) => week.tasks.length).map((week) => (
          <div key={week.label} className="rounded-md border border-[#e0e0e0] bg-white">
            <h3 className="border-b border-[#e0e0e0] px-4 py-3 text-sm font-semibold text-[#161616]">{label.split(" ")[0]} {week.label}</h3>
            <ul>{week.tasks.map((todo) => <MonthTaskRow key={todo.id} todo={todo} busy={busyId === todo.id}
              onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />)}</ul>
          </div>
        )) : null}
      </div>
    </section>
  );
}
