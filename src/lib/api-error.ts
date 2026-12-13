import crypto from "node:crypto";
import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "ARCHIVED_READ_ONLY"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VERSION_CONFLICT"
  | "LIST_CHANGED"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fields?: Record<string, string>;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    options?: {
      fields?: Record<string, string>;
      details?: Record<string, unknown>;
    }
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = options?.fields;
    this.details = options?.details;
  }
}

export function createRequestId(): string {
  return `req_${crypto.randomUUID().slice(0, 12)}`;
}

export function errorResponse(err: unknown, requestId = createRequestId()): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          ...(err.fields ? { fields: err.fields } : {}),
          ...(err.details ? { details: err.details } : {}),
          requestId,
        },
      },
      {
        status: err.status,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }

  console.error(
    JSON.stringify({
      event: "unhandled_api_error",
      requestId,
      message: err instanceof Error ? err.message : "Unknown error",
    })
  );

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
        requestId,
      },
    },
    {
      status: 500,
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}
