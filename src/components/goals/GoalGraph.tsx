import { horizons, type Goal } from "@/lib/goals";
import { labels } from "./GoalForm";

const segments = [
  { status: "completed", label: "Completed", color: "#24a148" },
  { status: "in_progress", label: "In progress", color: "#0f62fe" },
  { status: "paused", label: "Paused", color: "#f1c21b" },
  { status: "not_started", label: "Not started", color: "#a8a8a8" },
] as const;

export function GoalGraph({ goals }: { goals: Goal[] }) {
  const max = Math.max(1, ...horizons.map((h) => goals.filter((g) => g.horizon === h).length));
  return (
    <section className="rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs sm:p-6" aria-labelledby="goal-graph-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="goal-graph-title" className="text-base font-semibold text-[#161616]">Goals across your time frames</h2><p className="mt-1 text-sm text-[#525252]">See where your plan is taking shape.</p></div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#525252]" aria-label="Chart legend">
          {segments.map((s) => <span key={s.status} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[2px]" style={{backgroundColor:s.color}} />{s.label}</span>)}
        </div>
      </div>
      <div className="mt-6 space-y-3" role="list" aria-label="Goal counts by time frame">
        {horizons.map((h) => {
          const items = goals.filter((g) => g.horizon === h);
          return <div key={h} role="listitem" className="grid grid-cols-[5.5rem_minmax(0,1fr)_1.5rem] items-center gap-3 sm:grid-cols-[7rem_minmax(0,1fr)_2rem]">
            <span className="text-xs font-medium text-[#525252] sm:text-sm">{labels[h]}</span>
            <div className="h-6 overflow-hidden rounded-[3px] bg-[#f4f4f4]" aria-label={`${labels[h]}: ${items.length} goals`}>
              <div className="flex h-full" style={{width:`${items.length / max * 100}%`}}>
                {segments.map((s) => {
                  const count = items.filter((g) => g.status === s.status).length;
                  return count ? <div key={s.status} title={`${count} ${s.label.toLowerCase()}`} style={{width:`${count / items.length * 100}%`,backgroundColor:s.color}} /> : null;
                })}
              </div>
            </div>
            <span className="text-right text-sm font-semibold text-[#161616]">{items.length}</span>
          </div>;
        })}
      </div>
    </section>
  );
}
