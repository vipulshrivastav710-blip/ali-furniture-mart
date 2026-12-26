import { NextResponse } from "next/server";
import { getOptionalDb, getOptionalMediaBucket } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const db = getOptionalDb();
  const media = getOptionalMediaBucket();
  let dbReady = false;

  if (db) {
    try {
      await db.prepare("SELECT 1 AS ok").first();
      dbReady = true;
    } catch {
      dbReady = false;
    }
  }

  return NextResponse.json({
    ok: true,
    brand: "ALI FURNITURE MART",
    services: {
      d1: db ? (dbReady ? "ready" : "bound_unmigrated") : "missing",
      r2: media ? "bound" : "missing",
    },
    ts: new Date().toISOString(),
  });
}
