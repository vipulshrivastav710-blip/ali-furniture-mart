import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AdminUser } from "./types";
import { getOptionalDb, requireDb } from "./env";
import { logEvent } from "./log";

export const SESSION_COOKIE_NAME = "afm_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RATE_LIMIT_WINDOW_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 8;

const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export function generateSessionToken(): string {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  return bytesToHex(raw);
}

export async function verifyPassword(
  password: string,
  expectedHashB64: string,
  saltB64: string,
  iterations: number,
): Promise<boolean> {
  try {
    const saltBytes = base64ToBytes(saltB64);
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    );
    const derivedB64 = bytesToBase64(new Uint8Array(derivedBits));
    const [a, b] = await Promise.all([
      crypto.subtle.digest("SHA-256", encoder.encode(derivedB64)),
      crypto.subtle.digest("SHA-256", encoder.encode(expectedHashB64)),
    ]);
    const subtleWithTimingSafe = crypto.subtle as SubtleCrypto & {
      timingSafeEqual?: (left: BufferSource, right: BufferSource) => boolean;
    };
    if (typeof subtleWithTimingSafe.timingSafeEqual === "function") {
      return subtleWithTimingSafe.timingSafeEqual(a, b);
    }
    const left = new Uint8Array(a);
    const right = new Uint8Array(b);
    let diff = left.length ^ right.length;
    for (let i = 0; i < left.length; i += 1) {
      diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
    }
    return diff === 0;
  } catch (error) {
    logEvent("error", "password verification failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

export async function hashPassword(password: string): Promise<{
  hash: string;
  salt: string;
  iterations: number;
}> {
  const iterations = 100000;
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return {
    hash: bytesToBase64(new Uint8Array(derivedBits)),
    salt: bytesToBase64(salt),
    iterations,
  };
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "local"
  );
}

export function assertSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const origin = request.headers.get("Origin");
  if (!origin) {
    // Allow non-browser / curl requests only if no conflicting Origin; browsers always send Origin on fetch mutations.
    return true;
  }
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    return reqUrl.host === originUrl.host;
  } catch {
    return false;
  }
}

export async function isLoginRateLimited(
  email: string,
  ipAddress: string,
): Promise<boolean> {
  const db = requireDb();
  const windowCutoff = new Date(
    Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  )
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM login_attempts
       WHERE (identifier = ? OR ip_address = ?)
         AND succeeded = 0
         AND created_at >= ?`,
    )
    .bind(email.toLowerCase(), ipAddress, windowCutoff)
    .first<{ count: number }>();
  return Number(row?.count ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export async function recordLoginAttempt(
  email: string,
  ipAddress: string,
  succeeded: boolean,
): Promise<void> {
  const db = requireDb();
  await db
    .prepare(
      `INSERT INTO login_attempts (identifier, ip_address, succeeded) VALUES (?, ?, ?)`,
    )
    .bind(email.toLowerCase(), ipAddress, succeeded ? 1 : 0)
    .run();
}

export async function createAdminSession(
  userId: number,
  request: Request,
): Promise<{ token: string; expiresAt: Date }> {
  const db = requireDb();
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const userAgent = (request.headers.get("User-Agent") || "").slice(0, 250);
  const ipAddress = getClientIp(request);

  await db.batch([
    db.prepare(`DELETE FROM admin_sessions WHERE expires_at < datetime('now')`),
    db
      .prepare(
        `INSERT INTO admin_sessions (token_hash, user_id, expires_at, user_agent, ip_address)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .bind(
        tokenHash,
        userId,
        expiresAt.toISOString().slice(0, 19).replace("T", " "),
        userAgent,
        ipAddress,
      ),
    db
      .prepare(`UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?`)
      .bind(userId),
  ]);

  return { token, expiresAt };
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
  requestUrl: string,
): void {
  const isHttps = requestUrl.startsWith("https://");
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse, requestUrl: string): void {
  const isHttps = requestUrl.startsWith("https://");
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
}

function parseCookieHeader(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

async function getSessionUserByToken(token: string | null): Promise<AdminUser | null> {
  if (!token || token.length < 32) return null;
  const db = getOptionalDb();
  if (!db) return null;
  try {
    const tokenHash = await sha256Hex(token);
    const row = await db
      .prepare(
        `SELECT u.id, u.email, u.name, u.role, u.last_login_at
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
      )
      .bind(tokenHash)
      .first<AdminUser>();
    return row ?? null;
  } catch (error) {
    logEvent("error", "session lookup failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function getAdminFromRequest(request: Request): Promise<AdminUser | null> {
  const token = parseCookieHeader(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  return getSessionUserByToken(token);
}

export async function getAdminFromCookies(): Promise<AdminUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    return getSessionUserByToken(token);
  } catch {
    return null;
  }
}

export async function deleteSessionByRequest(request: Request): Promise<void> {
  const token = parseCookieHeader(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (!token) return;
  const db = getOptionalDb();
  if (!db) return;
  const tokenHash = await sha256Hex(token);
  await db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export async function requireAdminApi(
  request: Request,
): Promise<{ user: AdminUser } | { response: NextResponse }> {
  if (!assertSameOrigin(request)) {
    return {
      response: NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
    };
  }
  const user = await getAdminFromRequest(request);
  if (!user) {
    return {
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  return { user };
}
