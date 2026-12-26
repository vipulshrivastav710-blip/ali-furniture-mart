import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { inquiryCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const rawBody = await request.json();
    const parsed = inquiryCreateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Please review your inquiry details",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const db = requireDb();

    const result = await db
      .prepare(
        `INSERT INTO inquiries (inquiry_type, customer_name, email, phone, city, message, items_json, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`,
      )
      .bind(
        data.inquiry_type,
        data.customer_name,
        data.email,
        data.phone,
        data.city,
        data.message,
        JSON.stringify(data.items),
      )
      .run();

    logEvent("info", "inquiry submitted", {
      inquiryId: result.meta.last_row_id,
      type: data.inquiry_type,
      itemCount: data.items.length,
    });

    return NextResponse.json(
      {
        ok: true,
        id: result.meta.last_row_id,
        message: "Thank you. Our atelier concierge will reach out shortly.",
      },
      { status: 201 },
    );
  } catch (error) {
    logEvent("error", "POST /api/inquiries failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Unable to submit inquiry right now. Please try again." },
      { status: 500 },
    );
  }
}
