import { z } from "zod";
import { jsonOk, parseJsonBody, withApiAuth } from "@/lib/api-handler";
import { checkRateLimit } from "@/lib/security";
import { IMPORT_MAX_BYTES } from "@/lib/validation";
import { applyImport } from "@/services/transfer.service";

const importApplySchema = z
  .object({
    mode: z.enum(["merge", "replace"]),
    bundle: z.unknown(),
  })
  .strict();

export async function POST(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    checkRateLimit(`import:${user.appUserId}`, 10, 60_000);
    const body = await parseJsonBody(
      request,
      importApplySchema,
      IMPORT_MAX_BYTES
    );
    const counts = await applyImport(user.appUserId, body.bundle, body.mode);
    return jsonOk({ mode: body.mode, imported: counts });
  });
}
