import { NextResponse } from "next/server";
import { getCategories } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const categories = await getCategories(true);
    return NextResponse.json(
      { categories },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60",
        },
      },
    );
  } catch (error) {
    logEvent("error", "GET /api/categories failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}
