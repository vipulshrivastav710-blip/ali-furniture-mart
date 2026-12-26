import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getProductById } from "@/lib/catalog";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { slugify } from "@/lib/slug";
import { productUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  try {
    const product = await getProductById(numId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (error) {
    logEvent("error", "GET /api/admin/products/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  try {
    const rawBody = await request.json();
    const parsed = productUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload", issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const db = requireDb();
    const current = await getProductById(numId);
    if (!current) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const data = parsed.data;
    const fields: string[] = [];
    const values: Array<string | number | null> = [];

    if (data.name !== undefined) {
      fields.push("name = ?");
      values.push(data.name);
    }
    if (data.slug !== undefined) {
      const nextSlug = slugify(data.slug || data.name || current.name);
      if (nextSlug && nextSlug !== current.slug) {
        const conflict = await db
          .prepare(`SELECT id FROM products WHERE slug = ? AND id != ? LIMIT 1`)
          .bind(nextSlug, numId)
          .first<{ id: number }>();
        if (conflict) {
          return NextResponse.json({ error: "A piece with that URL slug already exists" }, { status: 409 });
        }
        fields.push("slug = ?");
        values.push(nextSlug);
      }
    }
    if (data.sku !== undefined) {
      fields.push("sku = ?");
      values.push(data.sku);
    }
    if (data.category_id !== undefined) {
      fields.push("category_id = ?");
      values.push(data.category_id);
    }
    if (data.price !== undefined) {
      fields.push("price = ?");
      values.push(data.price);
    }
    if (data.compare_at_price !== undefined) {
      fields.push("compare_at_price = ?");
      values.push(data.compare_at_price);
    }
    if (data.currency !== undefined) {
      fields.push("currency = ?");
      values.push(data.currency);
    }
    if (data.short_description !== undefined) {
      fields.push("short_description = ?");
      values.push(data.short_description);
    }
    if (data.description !== undefined) {
      fields.push("description = ?");
      values.push(data.description);
    }
    if (data.dimensions !== undefined) {
      fields.push("dimensions = ?");
      values.push(data.dimensions);
    }
    if (data.material !== undefined) {
      fields.push("material = ?");
      values.push(data.material);
    }
    if (data.finish !== undefined) {
      fields.push("finish = ?");
      values.push(data.finish);
    }
    if (data.lead_time !== undefined) {
      fields.push("lead_time = ?");
      values.push(data.lead_time);
    }
    if (data.stock_status !== undefined) {
      fields.push("stock_status = ?");
      values.push(data.stock_status);
    }
    if (data.badge !== undefined) {
      fields.push("badge = ?");
      values.push(data.badge);
    }
    if (data.is_featured !== undefined) {
      fields.push("is_featured = ?");
      values.push(data.is_featured ? 1 : 0);
    }
    if (data.is_published !== undefined) {
      fields.push("is_published = ?");
      values.push(data.is_published ? 1 : 0);
    }
    if (data.images !== undefined) {
      fields.push("images_json = ?");
      values.push(JSON.stringify(data.images));
    }
    if (data.specs !== undefined) {
      fields.push("specs_json = ?");
      values.push(JSON.stringify(data.specs));
    }
    if (data.sort_order !== undefined) {
      fields.push("sort_order = ?");
      values.push(data.sort_order);
    }

    if (fields.length === 0) {
      return NextResponse.json({ product: current });
    }

    fields.push("updated_at = datetime('now')");
    values.push(numId);

    await db
      .prepare(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`)
      .bind(...values)
      .run();

    const updated = await getProductById(numId);
    logEvent("info", "product updated", { productId: numId, by: auth.user.email });
    return NextResponse.json({ product: updated });
  } catch (error) {
    logEvent("error", "PATCH /api/admin/products/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  try {
    const db = requireDb();
    const res = await db.prepare(`DELETE FROM products WHERE id = ?`).bind(numId).run();
    if (!res.meta.changes) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    logEvent("info", "product deleted", { productId: numId, by: auth.user.email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logEvent("error", "DELETE /api/admin/products/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
