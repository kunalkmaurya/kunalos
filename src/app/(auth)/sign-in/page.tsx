"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { authClient } from "@/lib/auth-client";
import { sanitizeRedirectPath } from "@/lib/security";

const IS_DEV = process.env.NODE_ENV !== "production";

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = sanitizeRedirectPath(params.get("next"));
  const expired = params.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    expired ? "Your session expired. Please sign in again." : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signIn.email({ email, password });
      if (res.error) {
        setError(res.error.message ?? "Invalid email or password.");
        setLoading(false);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Sign in" subtitle="Access your personal learning workspace">
      <div className="space-y-4">
        {error ? (
          <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
            {error}
          </div>
        ) : null}
        <GoogleSignInButton
          callbackURL={nextPath}
          disabled={loading}
          onError={(msg) => setError(msg)}
        />
        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#e0e0e0]" />
          <span className="mx-3 shrink-0 text-xs uppercase text-[#6f6f6f]">or</span>
          <div className="flex-grow border-t border-[#e0e0e0]" />
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-medium text-[#525252]">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-xs font-medium text-[#525252]">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex h-10 w-full items-center justify-center rounded-[3px] bg-[#0f62fe] px-4 text-sm font-medium text-white hover:bg-[#0353e9] disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
        {IS_DEV ? (
          <button
            type="button"
            onClick={() => {
              setEmail("learner@example.com");
              setPassword("TestPassword123!");
              setError(null);
            }}
            className="flex h-9 w-full items-center justify-center rounded-[3px] border border-[#c6c6c6] bg-[#f4f4f4] px-4 text-xs font-medium text-[#161616] hover:bg-[#e0e0e0]"
          >
            Autofill test user (dev only)
          </button>
        ) : null}
        </form>
      </div>
      <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-[#e0e0e0] pt-4 text-xs">
        <Link href="/sign-up" className="text-[#0f62fe] hover:underline">
          Create an account
        </Link>
        <Link href="/forgot-password" className="text-[#0f62fe] hover:underline">
          Forgot password?
        </Link>
      </div>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading...</div>}>
      <SignInForm />
    </Suspense>
  );
}
