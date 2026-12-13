"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { authClient } from "@/lib/auth-client";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"idle" | "verifying" | "done" | "error">(
    token ? "verifying" : "idle"
  );

  useEffect(() => {
    if (!token) return;
    authClient
      .verifyEmail({ query: { token } })
      .then((res) => setStatus(res.error ? "error" : "done"))
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <AuthShell title="Email verification" subtitle="Confirm your email address">
      {status === "verifying" ? (
        <p className="text-sm text-[#525252]">Verifying your email...</p>
      ) : status === "done" ? (
        <div className="border-l-4 border-[#198038] bg-[#defbe6] p-4 text-sm text-[#161616]">
          Your email is verified. You can now use your workspace.
        </div>
      ) : status === "error" ? (
        <div className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-4 text-sm text-[#da1e28]">
          This verification link is invalid or expired.
        </div>
      ) : (
        <p className="text-sm text-[#525252]">
          Check your inbox for a verification link.
        </p>
      )}
      <div className="mt-6 border-t border-[#e0e0e0] pt-4 text-xs">
        <Link href="/" className="text-[#0f62fe] hover:underline">
          Go to dashboard
        </Link>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
