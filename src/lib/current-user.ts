import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "@/db/pool";
import { auth } from "@/lib/auth";
import { ApiError } from "@/lib/api-error";

export interface AuthenticatedUser {
  appUserId: string;
  authSubject: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

/**
 * Race-safe lookup/creation of the internal app_users record.
 */
export async function ensureAppUser(
  authProvider: string,
  authSubject: string
): Promise<string> {
  await query(
    `INSERT INTO app_users (auth_provider, auth_subject)
     VALUES ($1, $2)
     ON CONFLICT (auth_provider, auth_subject) DO NOTHING`,
    [authProvider, authSubject]
  );

  const result = await query<{ id: string }>(
    `SELECT id FROM app_users WHERE auth_provider = $1 AND auth_subject = $2`,
    [authProvider, authSubject]
  );

  if (!result.rows[0]) {
    throw new Error("Failed to resolve application user record.");
  }

  return result.rows[0].id;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const reqHeaders = await headers();
  const session = await auth.api.getSession({ headers: reqHeaders });
  if (!session?.user) {
    return null;
  }

  const appUserId = await ensureAppUser("better-auth", session.user.id);
  return {
    appUserId,
    authSubject: session.user.id,
    email: session.user.email,
    name: session.user.name,
    emailVerified: Boolean(session.user.emailVerified),
  };
}

export async function requirePageUser(nextPath = "/"): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
    redirect(`/sign-in?next=${encodeURIComponent(safeNext)}`);
  }
  return user;
}

export async function requireApiUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError(401, "UNAUTHENTICATED", "Authentication is required.");
  }
  return user;
}
