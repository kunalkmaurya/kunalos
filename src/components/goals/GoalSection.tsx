import type { Goal, Horizon } from "@/lib/goals";
import { labels } from "./GoalForm";

export function GoalSection({ horizon, goals, onEdit, onDelete }: {
  horizon: Horizon;
  goals: Goal[];
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}) {
  const items = goals.filter((goal) => goal.horizon === horizon);
  return (
    <section className="min-w-0 rounded-md border border-[#e0e0e0] bg-white shadow-2xs">
      <div className="flex items-center justify-between gap-3 border-b border-[#e0e0e0] px-5 py-4"><h2 className="text-base font-semibold text-[#161616]">{labels[horizon]}</h2><span className="text-xs text-[#525252]">{items.length} {items.length === 1 ? "goal" : "goals"}</span></div>
      {items.length === 0 ? (
        <p className="px-5 py-6 text-sm text-[#525252]">No goals for this time frame yet.</p>
      ) : (
        <ul className="divide-y divide-[#e0e0e0]">
          {items.map((goal) => (
            <li key={goal.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 text-sm font-semibold text-[#161616]">{goal.title}</h3>
                <span className="rounded-[3px] bg-[#f4f4f4] px-2 py-0.5 text-xs text-[#525252]">
                  {goal.status.replaceAll("_", " ")}
                </span>
              </div>
              {goal.description ? <p className="mt-2 text-sm leading-5 text-[#525252]">{goal.description}</p> : null}
              {goal.targetDate || goal.parentId ? (
                <p className="mt-2 text-xs text-[#525252]">
                  {goal.targetDate ? `Target: ${goal.targetDate}` : null}
                  {goal.targetDate && goal.parentId ? " · " : null}
                  {goal.parentId ? `Supports: ${goals.find((item) => item.id === goal.parentId)?.title ?? "Longer goal"}` : null}
                </p>
              ) : null}
              <div className="mt-3 flex gap-4 text-xs font-medium">
                <button type="button" onClick={() => onEdit(goal)} className="text-[#0f62fe] hover:underline">Edit</button>
                <button type="button" onClick={() => onDelete(goal)} className="text-[#da1e28] hover:underline">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
