import { getOptionalMediaBucket } from "@/lib/env";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> },
): Promise<Response> {
  try {
    const { key } = await context.params;
    const decodedParts = key.map((part) => decodeURIComponent(part));

    if (
      decodedParts.length === 0 ||
      decodedParts.some((p) => !p || p === "." || p === ".." || p.includes("\\") || p.includes("\0"))
    ) {
      return new Response("Invalid media key", { status: 400 });
    }

    const objectKey = decodedParts.join("/");
    const bucket = getOptionalMediaBucket();
    if (!bucket) {
      return new Response("R2 media storage is not enabled yet", { status: 503 });
    }
    const object = await bucket.get(objectKey);

    if (object === null) {
      return new Response("Not Found", { status: 404 });
    }

    const ifNoneMatch = request.headers.get("If-None-Match");
    if (ifNoneMatch && object.httpEtag && ifNoneMatch === object.httpEtag) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: object.httpEtag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    if (!headers.get("Content-Type")) {
      headers.set("Content-Type", "application/octet-stream");
    }
    headers.set("ETag", object.httpEtag);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, { headers });
  } catch (error) {
    logEvent("error", "GET /api/media/[...key] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return new Response("Failed to retrieve media", { status: 500 });
  }
}
