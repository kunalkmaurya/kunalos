"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (res.error) {
        setError(res.error.message ?? "Unable to request reset.");
      } else {
        setSent(true);
      }
    } catch {
      setError("Unable to request password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your email to receive a password reset link"
    >
      {sent ? (
        <div className="border-l-4 border-[#198038] bg-[#defbe6] p-4 text-sm text-[#161616]">
          If an account exists for {email}, a reset link has been sent.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
              {error}
            </div>
          ) : null}
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#525252]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-10 w-full border-b border-[#8d8d8d] bg-[#f4f4f4] px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-between bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
          >
            <span>{loading ? "Sending..." : "Send reset link"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>
      )}
      <div className="mt-6 border-t border-[#e0e0e0] pt-4 text-xs">
        <Link href="/sign-in" className="text-[#0f62fe] hover:underline">
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
