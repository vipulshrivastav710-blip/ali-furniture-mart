import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getAdminStats } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const stats = await getAdminStats();
    return NextResponse.json({ stats });
  } catch (error) {
    logEvent("error", "GET /api/admin/stats failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load dashboard stats" }, { status: 500 });
  }
}
