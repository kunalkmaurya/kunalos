"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LEARNING_NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/subjects", label: "Subjects" },
  { href: "/search", label: "Search" },
  { href: "/reviews", label: "Reviews" },
  { href: "/archive", label: "Archive" },
  { href: "/profile", label: "Profile" },
  { href: "/settings/data", label: "Settings & Data" },
] as const;

const CONTENT_NAV = [
  { href: "/content", view: "overview", label: "Content Overview" },
  { href: "/content?view=pipeline", view: "pipeline", label: "Editorial Pipeline" },
  { href: "/content?view=drafts", view: "drafts", label: "Drafts & Notes" },
  { href: "/content?view=references", view: "references", label: "References" },
] as const;

const TODO_NAV = [
  { href: "/todos", view: "all", label: "All Todos" },
  { href: "/todos?view=board", view: "board", label: "Kanban Board" },
  { href: "/todos?view=pending", view: "pending", label: "Pending" },
  { href: "/todos?view=completed", view: "completed", label: "Completed" },
  { href: "/todos?view=topic-tasks", view: "topic-tasks", label: "Topic Tasks" },
] as const;

const GOALS_NAV = [
  { href: "/goals", view: "overview", label: "Overview" },
  { href: "/goals?view=focus", view: "focus", label: "Month & week focus" },
  { href: "/goals?view=ten_year", view: "ten_year", label: "10-year goals" },
  { href: "/goals?view=five_year", view: "five_year", label: "5-year goals" },
  { href: "/goals?view=two_year", view: "two_year", label: "2-year goals" },
  { href: "/goals?view=one_year", view: "one_year", label: "1-year goals" },
  { href: "/goals?view=month", view: "month", label: "Monthly goals" },
  { href: "/goals?view=week", view: "week", label: "Weekly goals" },
] as const;

const WORKSPACE_LINKS = [
  { href: "/subjects", label: "All Subjects" },
  { href: "/search", label: "Search" },
  { href: "/profile", label: "Profile" },
  { href: "/settings/data", label: "Settings & Data" },
] as const;

function NavSection({
  title,
  items,
  spaced = false,
}: {
  title: string;
  items: ReadonlyArray<{ href: string; label: string; active: boolean }>;
  spaced?: boolean;
}) {
  return (
    <>
      <p className={`${spaced ? "mt-4 " : ""}px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#525252]`}>
        {title}
      </p>
      <nav aria-label={`${title} navigation`} className="flex flex-col gap-0.5">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`rounded-[3px] px-3 py-2 text-sm transition-colors ${
              item.active
                ? "bg-[#edf5ff] font-medium text-[#0f62fe]"
                : "text-[#525252] hover:bg-[#f4f4f4] hover:text-[#161616]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

/**
 * Context-aware right sidebar navigation: adapts to Todo, Content, or standard Workspace routes.
 */
export function RightNavSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isContent = pathname.startsWith("/content");
  const isTodos = pathname.startsWith("/todos");
  const isGoals = pathname.startsWith("/goals");
  const activeView = searchParams.get("view") || (isTodos ? "all" : "overview");

  const workspaceItems = WORKSPACE_LINKS.map((i) => ({
    ...i,
    active: pathname.startsWith(i.href),
  }));

  if (isGoals) return <><NavSection title="Goals" items={GOALS_NAV.map(i=>({...i,active:activeView===i.view}))} /><NavSection title="Workspace" items={workspaceItems} spaced /></>;

  if (isTodos) {
    return (
      <>
        <NavSection
          title="Todo"
          items={TODO_NAV.map((i) => ({ ...i, active: pathname === "/todos" && activeView === i.view }))}
        />
        <NavSection title="Workspace" items={workspaceItems} spaced />
      </>
    );
  }

  if (isContent) {
    return (
      <>
        <NavSection
          title="Content"
          items={CONTENT_NAV.map((i) => ({ ...i, active: pathname === "/content" && activeView === i.view }))}
        />
        <NavSection title="Workspace" items={workspaceItems} spaced />
      </>
    );
  }

  return (
    <NavSection
      title="Navigation"
      items={LEARNING_NAV.map((i) => ({
        ...i,
        active: i.href === "/" ? pathname === "/" : pathname.startsWith(i.href),
      }))}
    />
  );
}
