import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getStoreSettings } from "@/lib/catalog";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { ALLOWED_SETTING_KEYS, settingsUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const settings = await getStoreSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    logEvent("error", "GET /api/admin/settings failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if ("response" in auth) return auth.response;

  try {
    const rawBody = await request.json();
    const parsed = settingsUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
        { status: 400 },
      );
    }

    const db = requireDb();
    const allowedSet = new Set<string>(ALLOWED_SETTING_KEYS);
    const statements = Object.entries(parsed.data.settings)
      .filter(([key]) => allowedSet.has(key))
      .map(([key, value]) =>
        db
          .prepare(
            `INSERT INTO store_settings (key, value, updated_at)
             VALUES (?, ?, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
          )
          .bind(key, value),
      );

    if (statements.length > 0) {
      await db.batch(statements);
    }

    const updated = await getStoreSettings();
    logEvent("info", "store settings updated", {
      keys: statements.length,
      by: auth.user.email,
    });
    return NextResponse.json({ settings: updated });
  } catch (error) {
    logEvent("error", "PUT /api/admin/settings failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
