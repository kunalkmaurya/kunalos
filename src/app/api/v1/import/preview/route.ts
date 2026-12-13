import { z } from "zod";
import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { checkRateLimit } from "@/lib/security";
import { IMPORT_MAX_BYTES } from "@/lib/validation";
import { validateAndCountImport } from "@/services/transfer.service";

const previewSchema = z
  .object({
    bundle: z.unknown(),
  })
  .strict();

export async function POST(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    checkRateLimit(`import:${user.appUserId}`, 10, 60_000);
    const body = await parseJsonBody(request, previewSchema, IMPORT_MAX_BYTES);
    const { counts } = validateAndCountImport(body.bundle);
    return jsonOk({ counts });
  });
}
