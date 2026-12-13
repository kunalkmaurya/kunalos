import type { ReactNode } from "react";
import { BrandIcon } from "@/components/shell/BrandIcon";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f4f4] text-[#161616]">
      <header className="flex h-12 items-center gap-2 border-b border-[#393939] bg-[#161616] px-4 text-white">
        <BrandIcon className="h-6 w-6 shrink-0" />
        <span className="text-sm font-semibold tracking-tight">
          Kunal OS
        </span>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-md border border-[#e0e0e0] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-[#161616]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#525252]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
