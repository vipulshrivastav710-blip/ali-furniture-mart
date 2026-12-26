import { NextResponse } from "next/server";
import { getProducts } from "@/lib/catalog";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category") ?? undefined;
    const search = searchParams.get("q") ?? undefined;
    const featuredOnly = searchParams.get("featured") === "1";

    const products = await getProducts({
      categorySlug,
      search,
      featuredOnly,
      includeUnpublished: false,
    });

    return NextResponse.json(
      { products },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60",
        },
      },
    );
  } catch (error) {
    logEvent("error", "GET /api/products failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}
