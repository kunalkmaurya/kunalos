"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { authClient } from "@/lib/auth-client";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) {
        setError(res.error.message ?? "Invalid or expired reset token.");
        setLoading(false);
        return;
      }
      router.push("/sign-in");
    } catch {
      setError("Unable to reset password.");
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Choose new password" subtitle="Set a strong password for your account">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
            {error}
          </div>
        ) : null}
        <div>
          <label htmlFor="password" className="block text-xs font-medium text-[#525252]">
            New password (minimum 8 characters)
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 h-10 w-full border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="flex h-11 w-full items-center justify-between bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
        >
          <span>{loading ? "Updating..." : "Update password"}</span>
          <span aria-hidden="true">→</span>
        </button>
      </form>
      <div className="mt-6 border-t border-[#e0e0e0] pt-4 text-xs">
        <Link href="/sign-in" className="text-[#0f62fe] hover:underline">
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
