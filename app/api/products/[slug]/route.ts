import { NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  try {
    const { slug } = await context.params;
    const product = await getProductBySlug(slug, false);
    if (!product) {
      return NextResponse.json({ error: "Piece not found" }, { status: 404 });
    }
    return NextResponse.json(
      { product },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60",
        },
      },
    );
  } catch (error) {
    logEvent("error", "GET /api/products/[slug] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load piece" }, { status: 500 });
  }
}
