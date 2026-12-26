import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getProductById, getProducts } from "@/lib/catalog";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { slugify } from "@/lib/slug";
import { productCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category") ?? undefined;
    const search = searchParams.get("q") ?? undefined;
    const products = await getProducts({
      categorySlug,
      search,
      includeUnpublished: true,
    });
    return NextResponse.json({ products });
  } catch (error) {
    logEvent("error", "GET /api/admin/products failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const rawBody = await request.json();
    const parsed = productCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = requireDb();
    let slug = slugify(data.slug && data.slug.length > 0 ? data.slug : data.name);
    if (!slug) {
      slug = `piece-${Date.now()}`;
    }

    const existing = await db
      .prepare(`SELECT id FROM products WHERE slug = ? LIMIT 1`)
      .bind(slug)
      .first<{ id: number }>();
    if (existing) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const result = await db
      .prepare(
        `INSERT INTO products (
          slug, name, sku, category_id, price, compare_at_price, currency,
          short_description, description, dimensions, material, finish, lead_time,
          stock_status, badge, is_featured, is_published, images_json, specs_json, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        slug,
        data.name,
        data.sku,
        data.category_id ?? null,
        data.price,
        data.compare_at_price ?? null,
        data.currency,
        data.short_description,
        data.description,
        data.dimensions,
        data.material,
        data.finish,
        data.lead_time,
        data.stock_status,
        data.badge,
        data.is_featured ? 1 : 0,
        data.is_published ? 1 : 0,
        JSON.stringify(data.images),
        JSON.stringify(data.specs),
        data.sort_order,
      )
      .run();

    const createdId = Number(result.meta.last_row_id);
    const product = await getProductById(createdId);
    logEvent("info", "product created", { productId: createdId, slug, by: auth.user.email });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    logEvent("error", "POST /api/admin/products failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
