"use client";
import { useState } from "react";
import { horizons, type Goal, type GoalInput, type Horizon } from "@/lib/goals";

export const labels: Record<Horizon,string> = {ten_year:"10 years",five_year:"5 years",two_year:"2 years",one_year:"1 year",month:"This month",week:"This week"};
export function GoalForm({ goal, goals, defaultHorizon, onSave, onCancel }: {
  goal?: Goal; goals: Goal[]; defaultHorizon: Horizon; onSave: (input: GoalInput) => Promise<void>; onCancel: () => void;
}) {
  const [title,setTitle] = useState(goal?.title ?? "");
  const [description,setDescription] = useState(goal?.description ?? "");
  const [horizon,setHorizon] = useState<Horizon>(goal?.horizon ?? defaultHorizon);
  const [status,setStatus] = useState<GoalInput["status"]>(goal?.status ?? "not_started");
  const [targetDate,setTargetDate] = useState(goal?.targetDate ?? "");
  const [parentId,setParentId] = useState(goal?.parentId ?? "");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const parents = goals.filter(item => item.id !== goal?.id && horizons.indexOf(item.horizon) < horizons.indexOf(horizon));
  return <form className="grid gap-4 rounded-md border border-[#e0e0e0] bg-white p-5 shadow-2xs" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setError("");
    try { await onSave({title,description:description || null,horizon,status,targetDate:targetDate || null,parentId:parentId || null}); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save goal."); }
    finally { setBusy(false); }
  }}>
    <h2 className="text-base font-semibold text-[#161616]">{goal ? "Edit goal" : "Create a goal"}</h2>
    <label className="grid gap-1 text-sm font-medium text-[#161616]">Goal title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} className="rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2" placeholder="What do you want to achieve?" /></label>
    <label className="grid gap-1 text-sm font-medium text-[#161616]">Description<textarea maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} className="min-h-20 rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2" placeholder="Why this matters or what success looks like" /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-medium text-[#161616]">Time frame<select value={horizon} onChange={e=>{setHorizon(e.target.value as Horizon);setParentId("");}} className="rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2">{horizons.map(h=><option key={h} value={h}>{labels[h]}</option>)}</select></label>
      <label className="grid gap-1 text-sm font-medium text-[#161616]">Target date (optional)<input type="date" value={targetDate} onChange={e=>setTargetDate(e.target.value)} className="rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2" /></label>
      <label className="grid gap-1 text-sm font-medium text-[#161616]">Status<select value={status} onChange={e=>setStatus(e.target.value as GoalInput["status"])} className="rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2"><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="paused">Paused</option><option value="completed">Completed</option></select></label>
      <label className="grid gap-1 text-sm font-medium text-[#161616]">Supports a longer goal (optional)<select value={parentId} onChange={e=>setParentId(e.target.value)} className="rounded-[3px] border border-[#c6c6c6] bg-white px-3 py-2"><option value="">No linked goal</option>{parents.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    </div>
    {error && <p role="alert" className="text-sm text-[#da1e28]">{error}</p>}
    <div className="flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-[3px] px-3 py-2 text-sm hover:bg-[#f4f4f4]">Cancel</button><button disabled={busy} className="rounded-[3px] bg-[#0f62fe] px-4 py-2 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50">{busy ? "Saving…" : "Save goal"}</button></div>
  </form>;
}
