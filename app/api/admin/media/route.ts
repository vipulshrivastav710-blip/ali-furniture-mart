import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getMediaAssets } from "@/lib/catalog";
import { getOptionalMediaBucket, requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import {
  MAX_UPLOAD_BYTES,
  buildR2ObjectKey,
  detectImageSignature,
  validateImageMime,
} from "@/lib/r2";
import type { MediaAsset } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const assets = await getMediaAssets();
    return NextResponse.json({ assets });
  } catch (error) {
    logEvent("error", "GET /api/admin/media failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load media library" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const altTextRaw = formData.get("alt_text");
    const altText =
      typeof altTextRaw === "string" ? altTextRaw.trim().slice(0, 300) : "";

    if (!(fileEntry instanceof File)) {
      return NextResponse.json({ error: "Select an image file to upload" }, { status: 400 });
    }

    if (fileEntry.size <= 0) {
      return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
    }

    if (fileEntry.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be 10 MB or smaller" },
        { status: 413 },
      );
    }

    const declaredExt = validateImageMime(fileEntry.type);
    if (!declaredExt) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP, and AVIF images are allowed" },
        { status: 415 },
      );
    }

    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    const detectedMime = detectImageSignature(bytes);
    if (!detectedMime) {
      return NextResponse.json(
        { error: "File contents do not match a valid image format" },
        { status: 415 },
      );
    }

    const finalExt = validateImageMime(detectedMime) ?? declaredExt;
    const objectKey = buildR2ObjectKey(finalExt, fileEntry.name);
    const bucket = getOptionalMediaBucket();
    if (!bucket) {
      return NextResponse.json(
        {
          error:
            "Cloudflare R2 storage is not enabled yet. Choose an image from the Atelier Library tab or enable R2 in your Cloudflare Dashboard.",
        },
        { status: 503 },
      );
    }

    await bucket.put(objectKey, bytes, {
      httpMetadata: {
        contentType: detectedMime,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata: {
        originalName: fileEntry.name.slice(0, 120),
        uploadedBy: auth.user.email,
      },
    });

    const publicUrl = `/api/media/${objectKey}`;
    const db = requireDb();

    const result = await db
      .prepare(
        `INSERT INTO media_assets (r2_key, filename, content_type, size_bytes, alt_text, folder, url)
         VALUES (?, ?, ?, ?, ?, 'uploads', ?)`,
      )
      .bind(objectKey, fileEntry.name.slice(0, 180), detectedMime, bytes.byteLength, altText, publicUrl)
      .run();

    const asset = await db
      .prepare(`SELECT * FROM media_assets WHERE id = ?`)
      .bind(result.meta.last_row_id)
      .first<MediaAsset>();

    logEvent("info", "media uploaded to R2", {
      key: objectKey,
      bytes: bytes.byteLength,
      contentType: detectedMime,
      by: auth.user.email,
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (error) {
    logEvent("error", "POST /api/admin/media failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
