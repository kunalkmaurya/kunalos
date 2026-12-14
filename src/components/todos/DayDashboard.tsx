"use client";

import { Columns3, List } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MonthTaskRow } from "@/components/todos/MonthTaskRow";
import { TodoKanbanBoard } from "@/components/todos/TodoKanbanBoard";
import { dayLabel, dayTasks, shiftDay } from "@/components/todos/day-utils";
import { groupTodosByCategory } from "@/components/todos/todo-categories";
import type { TodoDto, TodoStatus } from "@/services/todos.service";

export function DayDashboard({ day, todos, busyId, onToggle, onMove, onUpdate, onDelete }: {
  day: string;
  todos: TodoDto[];
  busyId: string | null;
  onToggle: (todo: TodoDto) => void;
  onMove: (todo: TodoDto, status: TodoStatus) => void;
  onUpdate: (todo: TodoDto, body: { title?: string; dueDate?: string; priority?: TodoDto["priority"]; category?: string }) => Promise<boolean>;
  onDelete: (id: string) => void;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [layout, setLayout] = useState<"list" | "board">("board");
  const [selectedCategory, setSelectedCategory] = useState("");
  const dayItems = dayTasks(todos, day);
  const categories = groupTodosByCategory(dayItems);
  const activeCategory = !selectedCategory || categories.some((group) => group.label.toLocaleLowerCase() === selectedCategory)
    ? selectedCategory : "";
  const tasks = !activeCategory ? dayItems
    : dayItems.filter((task) => task.category.trim().toLocaleLowerCase() === activeCategory);
  const visible = tasks.filter((task) => filter === "all" || (filter === "done" ? task.isDone : !task.isDone));
  const completed = tasks.filter((task) => task.isDone).length;
  const open = tasks.length - completed;
  const high = tasks.filter((task) => !task.isDone && task.priority === "high").length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e0e0e0] bg-white p-4">
        <div><h2 className="text-base font-semibold text-[#161616]">{dayLabel(day)}</h2><p className="text-xs text-[#525252]">Manage tasks due this day</p></div>
        <div className="flex items-center gap-2">
          <input type="date" aria-label="Select day" value={day}
            onChange={(event) => { if (event.target.value) router.push(`/todos?view=day&day=${event.target.value}`); }}
            className="h-9 rounded-[3px] border border-[#c6c6c6] bg-white px-2 text-xs text-[#161616]" />
          <Link href={`/todos?view=day&day=${shiftDay(day, -1)}`} aria-label="Previous day" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-sm text-[#161616]">←</Link>
          <Link href="/todos?view=day" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-xs text-[#0f62fe]">Today</Link>
          <Link href={`/todos?view=day&day=${shiftDay(day, 1)}`} aria-label="Next day" className="rounded-[3px] border border-[#e0e0e0] px-3 py-2 text-sm text-[#161616]">→</Link>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[{ label: "Total", value: tasks.length }, { label: "Open", value: open }, { label: "Completed", value: completed }, { label: "High priority", value: high }].map((item) => (
          <div key={item.label} className="rounded-md border border-[#e0e0e0] bg-white p-4"><p className="text-xs text-[#525252]">{item.label}</p><p className="mt-1 text-2xl font-semibold text-[#161616]">{item.value}</p></div>
        ))}
      </div>
      <div className="rounded-md border border-[#e0e0e0] bg-white p-4">
        <div className="flex justify-between text-sm"><span>Day progress</span><span>{progress}%</span></div>
        <div className="mt-2 h-2 rounded-full bg-[#f4f4f4]"><div className="h-2 rounded-full bg-[#0f62fe]" style={{ width: `${progress}%` }} /></div>
      </div>
      <nav aria-label="Daily task categories" className="flex gap-1 overflow-x-auto border-b border-[#e0e0e0]">
        {[{ label: "All", count: dayItems.length, key: "" }, ...categories.map((group) => ({
          label: group.label, count: group.todos.length, key: group.label.toLocaleLowerCase(),
        }))].map((item) => (
          <button key={item.key} type="button" onClick={() => setSelectedCategory(item.key)} aria-pressed={activeCategory === item.key}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium ${activeCategory === item.key
              ? "border-[#0f62fe] text-[#0f62fe]" : "border-transparent text-[#525252] hover:text-[#161616]"}`}>
            {item.label} <span className="ml-1 text-xs">{item.count}</span>
          </button>
        ))}
      </nav>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#161616]">{layout === "list" ? "Tasks" : "Task board"}</h2>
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
        {visible.length === 0 ? <p className="rounded-md border border-[#e0e0e0] bg-white p-6 text-sm text-[#525252]">{tasks.length ? "No tasks match this filter." : "No tasks due this day. Add one above to start planning."}</p> : null}
        {visible.length > 0 && layout === "board" ? (
          <div className="space-y-5">{(activeCategory ? [{ label: "", todos: visible }] : groupTodosByCategory(visible)).map((group) => (
            <section key={group.label || activeCategory} className="space-y-2">
              {!activeCategory ? <h3 className="text-base font-semibold text-[#161616]">{group.label}</h3> : null}
              <TodoKanbanBoard todos={group.todos} busyId={busyId} onMove={onMove} onDelete={onDelete} />
            </section>
          ))}</div>
        ) : null}
        {layout === "list" && visible.length > 0 ? (
          <ul className="rounded-md border border-[#e0e0e0] bg-white">
            {visible.map((todo) => <MonthTaskRow key={todo.id} todo={todo} busy={busyId === todo.id}
              onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />)}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
