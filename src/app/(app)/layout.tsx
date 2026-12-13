import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { requirePageUser } from "@/lib/current-user";

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  const user = await requirePageUser("/");
  return <AppShell userEmail={user.email}>{children}</AppShell>;
}

export default function AuthenticatedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#f4f4f4] text-sm text-[#525252]">
          Loading workspace...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
