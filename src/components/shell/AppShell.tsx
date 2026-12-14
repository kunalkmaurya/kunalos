"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toggleLeftSidebar, toggleRightSidebar } from "@/store/workspace-slice";
import { BrandIcon } from "@/components/shell/BrandIcon";
import { ProfileMenu } from "@/components/shell/ProfileMenu";
import { RightNavSidebar } from "@/components/shell/RightNavSidebar";
import { SidebarOutline } from "@/components/shell/SidebarOutline";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { TopWorkspaceNav } from "@/components/shell/TopWorkspaceNav";

function SidebarToggleIcon({ open, side }: { open: boolean; side: "left" | "right" }) {
  const showLeftArrow = side === "left" ? open : !open;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1.75" y="2.25" width="12.5" height="11.5" rx="1.5" />
      <line x1={side === "left" ? "5.75" : "10.25"} y1="2.25" x2={side === "left" ? "5.75" : "10.25"} y2="13.75" />
      {showLeftArrow ? <polyline points="10.5 6 8.5 8 10.5 10" /> : <polyline points="5.5 6 7.5 8 5.5 10" />}
    </svg>
  );
}

export function AppShell({ userEmail, children }: { userEmail: string; children: ReactNode }) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const leftOpen = useAppSelector((state) => state.workspace.leftOpen);
  const rightOpen = useAppSelector((state) => state.workspace.rightOpen);

  const hasSubjectContext = /^\/(subjects|topics)\/[0-9a-f-]{36}/.test(pathname);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === "KeyB") {
        e.preventDefault();
        dispatch(toggleRightSidebar());
      } else if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.code === "KeyB" && hasSubjectContext) {
        e.preventDefault();
        dispatch(toggleLeftSidebar());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch, hasSubjectContext]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f4f4] text-[#161616]">
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[#393939] bg-[#161616] px-4 text-white">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
            <BrandIcon className="h-6 w-6 shrink-0" />
            <span>Kunal OS</span>
          </Link>
          <TopWorkspaceNav />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <ProfileMenu userEmail={userEmail} />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => dispatch(toggleRightSidebar())}
            aria-expanded={rightOpen}
            aria-controls="main-sidenav"
            aria-label={rightOpen ? "Hide navigation sidebar" : "Show navigation sidebar"}
            title={rightOpen ? "Hide navigation sidebar" : "Show navigation sidebar"}
            className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-[#525252] text-white hover:bg-[#353535]"
          >
            <SidebarToggleIcon open={rightOpen} side="right" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-x-clip">
        <SidebarOutline open={leftOpen} />
        <main className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">{children}</main>
        <div
          aria-hidden={!rightOpen}
          inert={!rightOpen || undefined}
          className={`sticky top-12 h-[calc(100dvh-3rem)] shrink-0 overflow-hidden transition-[width,opacity] duration-250 ease-out motion-reduce:transition-none ${
            rightOpen ? "w-56 opacity-100" : "pointer-events-none w-0 opacity-0"
          }`}
        >
          <aside
            id="main-sidenav"
            className={`h-full w-56 overflow-y-auto overscroll-contain border-l border-[#e0e0e0] bg-white px-2 py-3 transition-transform duration-250 ease-out motion-reduce:transition-none ${
              rightOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <Suspense fallback={null}>
              <RightNavSidebar />
            </Suspense>
          </aside>
        </div>
      </div>
    </div>
  );
}
