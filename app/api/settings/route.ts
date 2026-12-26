import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const settings = await getStoreSettings();
    return NextResponse.json(
      { settings },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60",
        },
      },
    );
  } catch (error) {
    logEvent("error", "GET /api/settings failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}
