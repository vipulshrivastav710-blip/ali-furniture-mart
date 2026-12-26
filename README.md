# ALI FURNITURE MART

> *Furniture That Makes Your House a Home* — **BY AZHAR ALI**

A premium luxury furniture showroom and bespoke management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, and **Cloudflare Workers** (via `vinext`), backed by **Cloudflare D1** (SQLite database) and **Cloudflare R2** (object storage for product & showroom imagery).

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Flagship Warm Ivory / Walnut Brown / Champagne Gold editorial website |
| `/products/[slug]` | Dedicated product detail view with specs, multi-image gallery, and direct quote form |
| `/admin/login` | Secure admin portal sign-in (PBKDF2-SHA256 + rate limiting + HttpOnly sessions) |
| `/admin` | Protected Atelier Admin Dashboard (Overview, Products CRUD, Categories CRUD, R2 Media Library, Inquiries CRM, Store Settings) |

### API Endpoints

- **Public**: `GET /api/health`, `GET /api/products`, `GET /api/products/[slug]`, `GET /api/categories`, `GET /api/settings`, `POST /api/inquiries`, `GET /api/media/[...key]`
- **Auth**: `POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/me`
- **Admin (session protected)**: `GET /api/admin/stats`, `GET/POST /api/admin/products`, `GET/PATCH/DELETE /api/admin/products/[id]`, `GET/POST /api/admin/categories`, `PATCH/DELETE /api/admin/categories/[id]`, `GET /api/admin/inquiries`, `PATCH/DELETE /api/admin/inquiries/[id]`, `GET/POST /api/admin/media`, `PATCH/DELETE /api/admin/media/[id]`, `GET/PUT /api/admin/settings`

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Apply local D1 schema & seed catalog

```bash
npx cf d1 migrations apply c8cf9137-b463-4862-ae4f-94a93014e50a --local
# Seed catalog into local D1 (strip leading comment lines or use --body):
node -e "const fs=require('fs'),{spawnSync}=require('child_process');const sql=fs.readFileSync('seed/0001_catalog.sql','utf8').split(/\r?\n/).filter(l=>!l.trim().startsWith('--')).join('\n');const r=spawnSync('npx',['cf','d1','raw','c8cf9137-b463-4862-ae4f-94a93014e50a','--local','--body',JSON.stringify({sql})],{stdio:'inherit',shell:true});process.exit(r.status??1);"
```

### 3. Create your local admin account

No credentials are hardcoded in source control. Generate a salted PBKDF2-SHA256 SQL statement via `scripts/create-admin.mjs`:

```powershell
$env:ADMIN_EMAIL = "owner@alifurnituremart.com"
$env:ADMIN_NAME = "Azhar Ali"
$env:ADMIN_PASSWORD = "your-strong-password-here"
node scripts/create-admin.mjs > admin.local.sql
```

Apply `admin.local.sql` to your local D1 database (`*.local.sql` is gitignored):

```bash
node -e "const fs=require('fs'),{spawnSync}=require('child_process');const sql=fs.readFileSync('admin.local.sql','utf8');const r=spawnSync('npx',['cf','d1','raw','c8cf9137-b463-4862-ae4f-94a93014e50a','--local','--body',JSON.stringify({sql})],{stdio:'inherit',shell:true});process.exit(r.status??1);"
```

### 4. Start development server

```bash
npm run dev
```

Visit `http://localhost:5173/` (or the port printed by Vite), `/admin/login`, and `/admin`.

---

## Cloudflare Production Deployment

### Prerequisites

1. **Authenticate `cf` CLI** (or set `CLOUDFLARE_API_TOKEN` in CI):
   ```bash
   npx cf auth login
   ```
2. **D1 database** (`ali-furniture-mart-db`, ID `c8cf9137-b463-4862-ae4f-94a93014e50a`) is already bound in `cloudflare.config.ts`. To create a fresh one instead:
   ```bash
   npx cf d1 create --name ali-furniture-mart-db
   ```
3. **Enable Cloudflare R2** in the Cloudflare Dashboard (*Storage & Databases → R2 Object Storage*), then create the media bucket:
   ```bash
   npx cf r2 buckets create ali-furniture-mart-media
   ```
4. **Apply remote schema migration, catalog seed, and your admin user SQL**:
   ```bash
   npx cf d1 migrations apply c8cf9137-b463-4862-ae4f-94a93014e50a
   node -e "const fs=require('fs'),{spawnSync}=require('child_process');const sql=fs.readFileSync('seed/0001_catalog.sql','utf8').split(/\r?\n/).filter(l=>!l.trim().startsWith('--')).join('\n');const r=spawnSync('npx',['cf','d1','raw','c8cf9137-b463-4862-ae4f-94a93014e50a','--body',JSON.stringify({sql})],{stdio:'inherit',shell:true});process.exit(r.status??1);"
   node -e "const fs=require('fs'),{spawnSync}=require('child_process');const sql=fs.readFileSync('admin.local.sql','utf8');const r=spawnSync('npx',['cf','d1','raw','c8cf9137-b463-4862-ae4f-94a93014e50a','--body',JSON.stringify({sql})],{stdio:'inherit',shell:true});process.exit(r.status??1);"
   ```
   Delete `admin.local.sql` once applied.

### Build & Deploy

```bash
npm run typecheck
npm run build
npm run deploy
```

> **Note on static-first assets:** In `cloudflare.config.ts`, `/_next/static/*`, `/images/*`, and `/favicon.ico` bypass the Worker and serve directly from Cloudflare's edge Static Assets CDN, while dynamic catalog routes, `/admin`, `/api/*`, D1 queries, and R2 media streaming execute in the Worker.

---

## GitHub Private Repository Setup

```bash
git remote add origin https://github.com/<your-username>/ali-furniture-mart.git
git branch -M main
git push -u origin main
```

Keep the repository visibility set to **Private** on GitHub. Ensure `.env*` and `*.local.sql` remain untracked (already configured in `.gitignore`).

---

## Security Notes

- Passwords hashed with Web Crypto **PBKDF2-SHA256** (100,000 iterations + per-user random salt) and verified via `crypto.subtle.timingSafeEqual`.
- Session tokens are 256-bit random values stored as **SHA-256 hashes** in D1 `admin_sessions`, delivered via `HttpOnly`, `SameSite=Lax`, and `Secure` (on HTTPS) cookies.
- Login endpoint includes **per-email / per-IP rate limiting** recorded in D1 `login_attempts`.
- All mutating endpoints enforce **same-origin CSRF checks** and strict **Zod** validation.
- R2 uploads enforce a **10 MB limit**, MIME allowlist, and **binary magic-byte verification**, served with `X-Content-Type-Options: nosniff`.
