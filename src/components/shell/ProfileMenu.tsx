"use client";

import { Database, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ProfileMenu({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        title={userEmail}
        className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-[#525252] text-white hover:bg-[#353535]"
      >
        <User className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1.5 w-60 rounded-md border border-[#e0e0e0] bg-white p-1.5 text-[#161616] shadow-lg"
        >
          <div className="border-b border-[#e0e0e0] px-2.5 py-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
              Account
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[#161616]">
              {userEmail}
            </p>
          </div>
          <div className="py-1">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-xs font-medium text-[#161616] hover:bg-[#f4f4f4]"
            >
              <User className="h-3.5 w-3.5 text-[#525252]" aria-hidden="true" />
              <span>Profile</span>
            </Link>
            <Link
              href="/settings/data"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-xs font-medium text-[#161616] hover:bg-[#f4f4f4]"
            >
              <Database className="h-3.5 w-3.5 text-[#525252]" aria-hidden="true" />
              <span>Settings &amp; Data</span>
            </Link>
          </div>
          <div className="border-t border-[#e0e0e0] pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="flex w-full items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-xs font-medium text-[#da1e28] hover:bg-[#fff1f1] disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
