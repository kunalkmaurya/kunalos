"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TOP_WORKSPACES = [
  { href: "/", label: "Learning", match: (p: string) => p === "/" || p.startsWith("/subjects") || p.startsWith("/topics") },
  { href: "/todos", label: "Todo", match: (p: string) => p.startsWith("/todos") },
  { href: "/content", label: "Content", match: (p: string) => p.startsWith("/content") },
  { href: "/finance", label: "Finance", match: (p: string) => p.startsWith("/finance") },
  { href: "/health", label: "Health", match: (p: string) => p.startsWith("/health") },
  { href: "/goals", label: "Goals", match: (p: string) => p.startsWith("/goals") },
] as const;

export function TopWorkspaceNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspace switcher" className="hidden items-center gap-1 md:flex">
      {TOP_WORKSPACES.map((ws) => {
        const active = ws.match(pathname);
        return (
          <Link
            key={ws.href}
            href={ws.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors ${
              active
                ? "bg-[#353535] text-white"
                : "text-[#c6c6c6] hover:bg-[#262626] hover:text-white"
            }`}
          >
            {ws.label}
          </Link>
        );
      })}
    </nav>
  );
}
