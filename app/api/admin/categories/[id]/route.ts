import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { slugify } from "@/lib/slug";
import type { Category } from "@/lib/types";
import { categoryUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  try {
    const rawBody = await request.json();
    const parsed = categoryUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category data" },
        { status: 400 },
      );
    }

    const db = requireDb();
    const current = await db
      .prepare(`SELECT * FROM categories WHERE id = ?`)
      .bind(numId)
      .first<Category>();
    if (!current) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const data = parsed.data;
    const fields: string[] = [];
    const values: Array<string | number> = [];

    if (data.name !== undefined) {
      fields.push("name = ?");
      values.push(data.name);
    }
    if (data.slug !== undefined) {
      const nextSlug = slugify(data.slug || data.name || current.name);
      if (nextSlug && nextSlug !== current.slug) {
        const conflict = await db
          .prepare(`SELECT id FROM categories WHERE slug = ? AND id != ? LIMIT 1`)
          .bind(nextSlug, numId)
          .first<{ id: number }>();
        if (conflict) {
          return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
        }
        fields.push("slug = ?");
        values.push(nextSlug);
      }
    }
    if (data.description !== undefined) {
      fields.push("description = ?");
      values.push(data.description);
    }
    if (data.image_url !== undefined) {
      fields.push("image_url = ?");
      values.push(data.image_url);
    }
    if (data.sort_order !== undefined) {
      fields.push("sort_order = ?");
      values.push(data.sort_order);
    }
    if (data.is_featured !== undefined) {
      fields.push("is_featured = ?");
      values.push(data.is_featured ? 1 : 0);
    }

    if (fields.length > 0) {
      fields.push("updated_at = datetime('now')");
      values.push(numId);
      await db
        .prepare(`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`)
        .bind(...values)
        .run();
    }

    const updated = await db
      .prepare(`SELECT * FROM categories WHERE id = ?`)
      .bind(numId)
      .first<Category>();
    return NextResponse.json({ category: updated });
  } catch (error) {
    logEvent("error", "PATCH /api/admin/categories/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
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
    return NextResponse.json({ error: "Invalid category ID" }, { status: 400 });
  }

  try {
    const db = requireDb();
    const res = await db.prepare(`DELETE FROM categories WHERE id = ?`).bind(numId).run();
    if (!res.meta.changes) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }
    logEvent("info", "category deleted", { categoryId: numId, by: auth.user.email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logEvent("error", "DELETE /api/admin/categories/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to delete category" }, { status: 500 });
  }
}
