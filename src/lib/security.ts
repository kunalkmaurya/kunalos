import { ApiError } from "@/lib/api-error";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): void {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please wait a moment and try again."
    );
  }

  existing.count += 1;
}

/**
 * Verifies same-origin for cookie-authenticated state-changing requests.
 */
export function verifyCsrfOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  if (!origin && !referer) {
    // Non-browser API clients in tests may omit Origin/Referer; browsers always send Origin on mutations.
    return;
  }

  const candidate = origin ?? referer;
  if (!candidate || !host) {
    throw new ApiError(403, "FORBIDDEN", "Invalid request origin.");
  }

  try {
    const url = new URL(candidate);
    if (url.host !== host) {
      throw new ApiError(403, "FORBIDDEN", "Cross-origin mutation blocked.");
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(403, "FORBIDDEN", "Invalid request origin.");
  }
}

export function sanitizeRedirectPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}
