export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: "same-origin",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/sign-in?expired=1&next=${next}`);
    }
    const err = json?.error;
    throw new ApiClientError(
      res.status,
      err?.code ?? "INTERNAL_ERROR",
      err?.message ?? `Request failed (${res.status})`,
      err?.fields,
      err?.details
    );
  }

  return json?.data as T;
}

export async function apiListFetch<T>(path: string): Promise<{
  data: T[];
  page: { nextCursor: string | null };
}> {
  const res = await fetch(path, { credentials: "same-origin" });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      window.location.assign("/sign-in?expired=1");
    }
    const err = json?.error;
    throw new ApiClientError(
      res.status,
      err?.code ?? "INTERNAL_ERROR",
      err?.message ?? `Request failed (${res.status})`,
      err?.fields,
      err?.details
    );
  }
  return {
    data: (json?.data ?? []) as T[],
    page: json?.page ?? { nextCursor: null },
  };
}
