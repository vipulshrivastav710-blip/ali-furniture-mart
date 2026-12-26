import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getInquiries } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? undefined;
    const inquiries = await getInquiries(status);
    return NextResponse.json({ inquiries });
  } catch (error) {
    logEvent("error", "GET /api/admin/inquiries failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load inquiries" }, { status: 500 });
  }
}
