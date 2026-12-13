"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { authClient } from "@/lib/auth-client";
import type { Progress } from "@/lib/progress";

interface ProfileProps {
  name: string;
  email: string;
  emailVerified: boolean;
  subjectCount: number;
  progress: Progress;
}

export function ProfileClient({
  name: initialName,
  email,
  emailVerified,
  subjectCount,
  progress,
}: ProfileProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const initials = (name.trim() || email).slice(0, 2).toUpperCase();

  async function handleUpdateName(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingName(true);
    setNameMsg(null);
    setNameErr(null);
    try {
      const res = await authClient.updateUser({ name: name.trim() });
      if (res.error) setNameErr(res.error.message ?? "Unable to update name.");
      else {
        setNameMsg("Profile name updated.");
        router.refresh();
      }
    } catch {
      setNameErr("Unable to update name.");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    setPwMsg(null);
    setPwErr(null);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (res.error) setPwErr(res.error.message ?? "Unable to change password.");
      else {
        setPwMsg("Password updated.");
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setPwErr("Unable to change password.");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-[#0f62fe] text-sm font-semibold text-white">
            {initials}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-[#161616]">{initialName}</h1>
              <span className={`rounded-[3px] px-2 py-0.5 text-[11px] font-bold uppercase ${emailVerified ? "bg-[#defbe6] text-[#198038]" : "bg-[#fcf4d6] text-[#8e6a00]"}`}>
                {emailVerified ? "Verified" : "Unverified"}
              </span>
            </div>
            <p className="text-sm text-[#525252]">{email}</p>
          </div>
        </div>
        <div className="min-w-[220px] flex-1 max-w-xs">
          <ProgressBar progress={progress} label={`${subjectCount} active subject(s)`} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-[#161616]">Profile Details</h2>
          <form onSubmit={handleUpdateName} className="mt-4 space-y-3">
            {nameErr ? <p role="alert" className="text-xs text-[#da1e28]">{nameErr}</p> : null}
            {nameMsg ? <p role="status" className="text-xs text-[#198038]">{nameMsg}</p> : null}
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#525252]">Display name</label>
              <input id="profile-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]" />
            </div>
            <button type="submit" disabled={savingName || !name.trim()} className="h-9 rounded-[3px] bg-[#0f62fe] px-4 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-50">
              {savingName ? "Saving..." : "Update name"}
            </button>
          </form>
        </section>

        <section className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-[#161616]">Security</h2>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            {pwErr ? <p role="alert" className="text-xs text-[#da1e28]">{pwErr}</p> : null}
            {pwMsg ? <p role="status" className="text-xs text-[#198038]">{pwMsg}</p> : null}
            <div>
              <label htmlFor="current-pw" className="block text-xs font-medium text-[#525252]">Current password</label>
              <input id="current-pw" type="password" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]" />
            </div>
            <div>
              <label htmlFor="new-pw" className="block text-xs font-medium text-[#525252]">New password (min 8 chars)</label>
              <input id="new-pw" type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <button type="submit" disabled={savingPw} className="h-9 rounded-[3px] bg-[#0f62fe] px-4 text-xs font-medium text-white hover:bg-[#0353e9] disabled:opacity-50">
                {savingPw ? "Updating..." : "Change password"}
              </button>
              <Link href="/settings/data" className="text-xs font-medium text-[#0f62fe] hover:underline">
                Export &amp; Backup →
              </Link>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
