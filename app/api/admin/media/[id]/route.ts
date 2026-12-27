import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getOptionalMediaBucket, requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import type { MediaAsset } from "@/lib/types";
import { mediaUpdateSchema } from "@/lib/validation";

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
    return NextResponse.json({ error: "Invalid media ID" }, { status: 400 });
  }

  try {
    const rawBody = await request.json();
    const parsed = mediaUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid alt text" },
        { status: 400 },
      );
    }

    const db = requireDb();
    await db
      .prepare(`UPDATE media_assets SET alt_text = ? WHERE id = ?`)
      .bind(parsed.data.alt_text, numId)
      .run();

    const asset = await db
      .prepare(`SELECT * FROM media_assets WHERE id = ?`)
      .bind(numId)
      .first<MediaAsset>();

    if (!asset) {
      return NextResponse.json({ error: "Media asset not found" }, { status: 404 });
    }
    return NextResponse.json({ asset });
  } catch (error) {
    logEvent("error", "PATCH /api/admin/media/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to update media asset" }, { status: 500 });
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
    return NextResponse.json({ error: "Invalid media ID" }, { status: 400 });
  }

  try {
    const db = requireDb();
    const asset = await db
      .prepare(`SELECT * FROM media_assets WHERE id = ?`)
      .bind(numId)
      .first<MediaAsset>();

    if (!asset) {
      return NextResponse.json({ error: "Media asset not found" }, { status: 404 });
    }

    const bucket = getOptionalMediaBucket();
    if (!bucket) {
      return NextResponse.json(
        { error: "Cloudflare R2 storage is not enabled yet." },
        { status: 503 },
      );
    }
    await bucket.delete(asset.r2_key);
    await db.prepare(`DELETE FROM media_assets WHERE id = ?`).bind(numId).run();

    logEvent("info", "media deleted from R2", { key: asset.r2_key, by: auth.user.email });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logEvent("error", "DELETE /api/admin/media/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to delete media asset" }, { status: 500 });
  }
}
