import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  clearSessionCookie,
  deleteSessionByRequest,
} from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    await deleteSessionByRequest(request);
  } catch (error) {
    logEvent("warn", "logout session deletion warning", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response, request.url);
  return response;
}
