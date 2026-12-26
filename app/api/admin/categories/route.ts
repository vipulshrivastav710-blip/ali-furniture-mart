import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { slugify } from "@/lib/slug";
import type { Category } from "@/lib/types";
import { categoryCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const categories = await getCategories(true);
    return NextResponse.json({ categories });
  } catch (error) {
    logEvent("error", "GET /api/admin/categories failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const rawBody = await request.json();
    const parsed = categoryCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = requireDb();
    let slug = slugify(data.slug && data.slug.length > 0 ? data.slug : data.name);
    if (!slug) slug = `collection-${Date.now()}`;

    const existing = await db
      .prepare(`SELECT id FROM categories WHERE slug = ? LIMIT 1`)
      .bind(slug)
      .first<{ id: number }>();
    if (existing) {
      return NextResponse.json(
        { error: "A category with this slug already exists" },
        { status: 409 },
      );
    }

    const result = await db
      .prepare(
        `INSERT INTO categories (slug, name, description, image_url, sort_order, is_featured)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        slug,
        data.name,
        data.description,
        data.image_url,
        data.sort_order,
        data.is_featured ? 1 : 0,
      )
      .run();

    const category = await db
      .prepare(`SELECT * FROM categories WHERE id = ?`)
      .bind(result.meta.last_row_id)
      .first<Category>();

    logEvent("info", "category created", { categoryId: result.meta.last_row_id, by: auth.user.email });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    logEvent("error", "POST /api/admin/categories failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
