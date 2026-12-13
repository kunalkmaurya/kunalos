import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api-handler";
import { exportUserData } from "@/services/transfer.service";

export async function GET(request: Request) {
  return withApiAuth(request, async ({ user }) => {
    const bundle = await exportUserData(user.appUserId);
    const filename = `learning-tracker-export-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}
