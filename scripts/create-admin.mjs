#!/usr/bin/env node
/**
 * Generate a secure PBKDF2-SHA256 SQL INSERT statement for an ALI FURNITURE MART admin user.
 * Never hardcodes credentials in source control.
 *
 * Usage (PowerShell):
 *   $env:ADMIN_EMAIL = "owner@alifurnituremart.com"
 *   $env:ADMIN_NAME = "Azhar Ali"
 *   $env:ADMIN_PASSWORD = "your-strong-password-here"
 *   node scripts/create-admin.mjs
 */
import crypto from "node:crypto";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const name = (process.env.ADMIN_NAME || "Azhar Ali").trim();
const password = process.env.ADMIN_PASSWORD || "";
const iterations = 100000;

if (!email || !email.includes("@")) {
  console.error("Error: Set ADMIN_EMAIL environment variable to a valid email address.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Error: Set ADMIN_PASSWORD environment variable (minimum 10 characters).");
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const derived = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");

const sqlEscape = (value) => value.replace(/'/g, "''");

const sql = `INSERT INTO admin_users (email, name, password_hash, password_salt, password_iterations, role)
VALUES ('${sqlEscape(email)}', '${sqlEscape(name)}', '${derived.toString("base64")}', '${salt.toString("base64")}', ${iterations}, 'owner')
ON CONFLICT(email) DO UPDATE SET
  name = excluded.name,
  password_hash = excluded.password_hash,
  password_salt = excluded.password_salt,
  password_iterations = excluded.password_iterations,
  role = excluded.role;`;

console.log(sql);
