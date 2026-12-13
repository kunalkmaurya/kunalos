import { NextResponse } from "next/server";
import { query } from "@/db/pool";

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await query("SELECT 1");
    return NextResponse.json(
      { status: "ok", database: "ok", timestamp },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "unavailable", timestamp },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
