import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  attachSessionCookie,
  createAdminSession,
  getClientIp,
  isLoginRateLimited,
  recordLoginAttempt,
  verifyPassword,
} from "@/lib/auth";
import { requireDb } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface AdminUserRow {
  id: number;
  email: string;
  name: string;
  role: "owner" | "editor";
  password_hash: string;
  password_salt: string;
  password_iterations: number;
  last_login_at: string | null;
}

export async function POST(request: Request): Promise<Response> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const rawBody = await request.json();
    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const ip = getClientIp(request);

    if (await isLoginRateLimited(email, ip)) {
      logEvent("warn", "admin login rate limited", { email, ip });
      return NextResponse.json(
        { error: "Too many failed attempts. Please wait 15 minutes and try again." },
        { status: 429 },
      );
    }

    const db = requireDb();
    const user = await db
      .prepare(
        `SELECT id, email, name, role, password_hash, password_salt, password_iterations, last_login_at
         FROM admin_users
         WHERE lower(email) = ?
         LIMIT 1`,
      )
      .bind(email)
      .first<AdminUserRow>();

    if (!user) {
      await recordLoginAttempt(email, ip, false);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ok = await verifyPassword(
      parsed.data.password,
      user.password_hash,
      user.password_salt,
      user.password_iterations,
    );

    if (!ok) {
      await recordLoginAttempt(email, ip, false);
      logEvent("warn", "admin login failed", { email, ip });
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await recordLoginAttempt(email, ip, true);
    const { token, expiresAt } = await createAdminSession(user.id, request);

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        last_login_at: user.last_login_at,
      },
    });
    attachSessionCookie(response, token, expiresAt, request.url);

    logEvent("info", "admin login succeeded", { userId: user.id, email: user.email });
    return response;
  } catch (error) {
    logEvent("error", "POST /api/admin/auth/login failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: "Sign in failed. Please try again." }, { status: 500 });
  }
}
