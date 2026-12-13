import { z } from "zod";
import { ApiError } from "@/lib/api-error";

export const NOTE_MAX_BYTES = 262_144; // 256 KB
export const IMPORT_MAX_BYTES = 5_242_880; // 5 MB

export const uuidSchema = z.string().uuid("Must be a valid UUID.");

export function assertUuid(value: string, label = "id"): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new ApiError(400, "VALIDATION_ERROR", `Invalid ${label}.`, {
      fields: { [label]: "Must be a valid UUID." },
    });
  }
  return parsed.data;
}

export function isValidHttpUrl(raw: string): boolean {
  if (raw.length < 1 || raw.length > 2048) return false;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const httpUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required.")
  .max(2048, "URL must be at most 2048 characters.")
  .refine(isValidHttpUrl, "URL must use http:// or https://.");

export const topicStatusSchema = z.enum([
  "not_started",
  "learning",
  "reviewing",
  "completed",
]);

export const topicPrioritySchema = z.enum(["low", "normal", "high"]);

export const orderIdsSchema = z
  .object({
    ids: z.array(uuidSchema).max(5000),
  })
  .strict();

export function parsePagination(searchParams: URLSearchParams): {
  limit: number;
  cursor: string | null;
} {
  const rawLimit = searchParams.get("limit");
  let limit = 20;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "limit must be an integer between 1 and 100.",
        { fields: { limit: "Must be between 1 and 100" } }
      );
    }
    limit = parsed;
  }
  const cursor = searchParams.get("cursor");
  return { limit, cursor };
}

export function encodeCursor(payload: Record<string, string | number>): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeCursor<T extends Record<string, unknown>>(
  cursor: string
): T {
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid cursor");
    }
    return parsed as T;
  } catch {
    throw new ApiError(400, "VALIDATION_ERROR", "Malformed pagination cursor.", {
      fields: { cursor: "Malformed cursor" },
    });
  }
}
