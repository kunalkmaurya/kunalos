"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { authClient } from "@/lib/auth-client";

const IS_DEV = process.env.NODE_ENV !== "production";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.signUp.email({ name, email, password });
      if (res.error) {
        setError(res.error.message ?? "Unable to create account.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to create account. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Start organizing subjects, sections, topics, and notes"
    >
      <div className="space-y-4">
        {error ? (
          <div role="alert" className="border-l-4 border-[#da1e28] bg-[#fff1f1] p-3 text-sm text-[#da1e28]">
            {error}
          </div>
        ) : null}
        <GoogleSignInButton
          callbackURL="/"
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
          <label htmlFor="name" className="block text-xs font-medium text-[#525252]">
            Name
          </label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 h-10 w-full rounded-[3px] border border-[#c6c6c6] bg-white px-3 text-sm focus:border-[#0f62fe]"
          />
        </div>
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
            Password (minimum 8 characters)
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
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
          {loading ? "Creating account..." : "Create account"}
        </button>
        {IS_DEV ? (
          <button
            type="button"
            onClick={() => {
              setName("Demo Learner");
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
      <div className="mt-6 border-t border-[#e0e0e0] pt-4 text-xs">
        <Link href="/sign-in" className="text-[#0f62fe] hover:underline">
          Already have an account? Sign in
        </Link>
      </div>
    </AuthShell>
  );
}
