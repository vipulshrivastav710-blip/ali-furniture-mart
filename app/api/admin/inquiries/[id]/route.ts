import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { mapInquiryRow } from "@/lib/catalog";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import type { Inquiry } from "@/lib/types";
import { inquiryUpdateSchema } from "@/lib/validation";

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
    return NextResponse.json({ error: "Invalid inquiry ID" }, { status: 400 });
  }

  try {
    const rawBody = await request.json();
    const parsed = inquiryUpdateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inquiry update" },
        { status: 400 },
      );
    }

    const fields: string[] = [];
    const values: Array<string | number> = [];

    if (parsed.data.status !== undefined) {
      fields.push("status = ?");
      values.push(parsed.data.status);
    }
    if (parsed.data.admin_notes !== undefined) {
      fields.push("admin_notes = ?");
      values.push(parsed.data.admin_notes);
    }
    if (fields.length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    fields.push("updated_at = datetime('now')");
    values.push(numId);

    const db = requireDb();
    await db
      .prepare(`UPDATE inquiries SET ${fields.join(", ")} WHERE id = ?`)
      .bind(...values)
      .run();

    const row = await db
      .prepare(`SELECT * FROM inquiries WHERE id = ?`)
      .bind(numId)
      .first<{
        id: number;
        inquiry_type: Inquiry["inquiry_type"];
        customer_name: string;
        email: string;
        phone: string;
        city: string;
        message: string;
        items_json: string;
        status: Inquiry["status"];
        admin_notes: string;
        created_at: string;
        updated_at: string;
      }>();

    if (!row) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }
    return NextResponse.json({ inquiry: mapInquiryRow(row) });
  } catch (error) {
    logEvent("error", "PATCH /api/admin/inquiries/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to update inquiry" }, { status: 500 });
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
    return NextResponse.json({ error: "Invalid inquiry ID" }, { status: 400 });
  }

  try {
    const db = requireDb();
    const res = await db.prepare(`DELETE FROM inquiries WHERE id = ?`).bind(numId).run();
    if (!res.meta.changes) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    logEvent("error", "DELETE /api/admin/inquiries/[id] failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Failed to delete inquiry" }, { status: 500 });
  }
}
