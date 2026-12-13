import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { requireApiUser, type AuthenticatedUser } from "@/lib/current-user";
import { verifyCsrfOrigin } from "@/lib/security";

export interface ApiContext {
  user: AuthenticatedUser;
  requestId: string;
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(
    { data },
    {
      status,
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}

export function jsonList<T>(
  data: T[],
  nextCursor: string | null
): NextResponse {
  return NextResponse.json(
    { data, page: { nextCursor } },
    {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}

export function jsonCreated<T>(data: T, location: string): NextResponse {
  return NextResponse.json(
    { data },
    {
      status: 201,
      headers: {
        Location: location,
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export function noContent(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
  maxBytes?: number
): Promise<T> {
  const rawText = await request.text();
  if (maxBytes && Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new ApiError(
      413,
      "PAYLOAD_TOO_LARGE",
      `Request body exceeds the ${Math.round(maxBytes / 1024)} KB limit.`
    );
  }

  let parsed: unknown;
  try {
    parsed = rawText.length > 0 ? JSON.parse(rawText) : {};
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "Invalid JSON request body.");
  }

  try {
    return schema.parse(parsed);
  } catch (err) {
    if (err instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of err.issues) {
        const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
        if (!fields[key]) {
          fields[key] = issue.message;
        }
      }
      throw new ApiError(400, "VALIDATION_ERROR", "Validation failed.", {
        fields,
      });
    }
    throw err;
  }
}

export async function withApiAuth(
  request: Request,
  handler: (ctx: ApiContext) => Promise<NextResponse>
): Promise<NextResponse> {
  const requestId = createRequestId();
  try {
    verifyCsrfOrigin(request);
    const user = await requireApiUser();
    return await handler({ user, requestId });
  } catch (err) {
    unstable_rethrow(err);
    return errorResponse(err, requestId);
  }
}
