"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { horizons, type Goal, type GoalInput, type Horizon } from "@/lib/goals";
import { GoalForm } from "./GoalForm";
import { GoalGraph } from "./GoalGraph";
import { GoalSection } from "./GoalSection";

export function GoalsDashboard({ initialGoals }: { initialGoals: Goal[] }) {
  const params = useSearchParams();
  const selected = params.get("view") ?? "overview";
  const [goals, setGoals] = useState(initialGoals);
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const [error, setError] = useState("");
  const visible = selected === "focus"
    ? (["month", "week"] as Horizon[])
    : horizons.filter((h) => selected === "overview" || selected === h);
  const activeCount = goals.filter((g) => g.status !== "completed").length;
  const completedCount = goals.filter((g) => g.status === "completed").length;

  async function save(input: GoalInput) {
    const isEdit = editing && editing !== "new";
    const result = await apiFetch<Goal>(
      isEdit ? `/api/v1/goals/${editing.id}` : "/api/v1/goals",
      { method: isEdit ? "PATCH" : "POST", body: JSON.stringify(input) },
    );
    setGoals((current) => isEdit
      ? current.map((goal) => goal.id === result.id ? result : goal)
      : [result, ...current]);
    setEditing(null);
    setError("");
  }

  async function remove(goal: Goal) {
    if (!window.confirm(`Delete “${goal.title}”? Linked shorter goals will remain, but lose this link.`)) return;
    try {
      await apiFetch(`/api/v1/goals/${goal.id}`, { method: "DELETE" });
      setGoals((current) => current.filter((item) => item.id !== goal.id)
        .map((item) => item.parentId === goal.id ? { ...item, parentId: null } : item));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete goal.");
    }
  }

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">Workspace / Goals</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#161616]">Goals Dashboard</h1>
          <p className="mt-1 text-sm text-[#525252]">Connect your 10-year vision to this week&apos;s actions.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")}
          className="h-10 rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9]">Create goal</button>
      </header>

      {error ? <div role="alert" className="rounded-[3px] border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {[{label:"Active goals",value:activeCount,hint:"In your plan"},{label:"Completed",value:completedCount,hint:"Goals reached"},{label:"Linked goals",value:goals.filter(g=>g.parentId).length,hint:"Connected to a longer goal"}].map(metric=><div key={metric.label} className="rounded-md border border-[#e0e0e0] bg-white p-4 shadow-2xs"><p className="text-xs font-medium uppercase tracking-wide text-[#525252]">{metric.label}</p><p className="mt-2 text-2xl font-semibold text-[#161616]">{metric.value}</p><p className="mt-1 text-xs text-[#525252]">{metric.hint}</p></div>)}
      </div>

      {editing ? (
        <GoalForm
          key={editing === "new" ? "new" : editing.id}
          goal={editing === "new" ? undefined : editing}
          goals={goals}
          defaultHorizon={horizons.includes(selected as Horizon) ? selected as Horizon : "one_year"}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      {selected === "overview" ? <GoalGraph goals={goals} /> : null}

      <div>
        <div className="mb-3"><h2 className="text-base font-semibold text-[#161616]">{selected === "focus" ? "Focus now" : selected === "overview" ? "Your goal timeline" : "Goals in this time frame"}</h2><p className="mt-1 text-sm text-[#525252]">{selected === "focus" ? "The month and week that move your bigger plans forward." : "Each shorter goal can support one longer goal."}</p></div>
        <div className="grid gap-4 lg:grid-cols-2">
        {visible.map((horizon) => (
          <GoalSection
            key={horizon}
            horizon={horizon}
            goals={goals}
            onEdit={setEditing}
            onDelete={(goal) => void remove(goal)}
          />
        ))}
        </div>
      </div>
    </div>
  );
}
