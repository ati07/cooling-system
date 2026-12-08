# ClimaGrid — Production Deployment & Integrations Guide

This guide covers connecting **Neon PostgreSQL**, authentication secrets, transactional email, Google Maps, analytics, and deploying to Vercel or any Node.js host.

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` (or configure in your hosting provider's secrets panel):

```bash
# Neon PostgreSQL (recommended pooled + direct URLs)
DATABASE_URL="postgresql://<user>:<password>@<ep-host>-pooler.<region>.aws.neon.tech/<db>?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://<user>:<password>@<ep-host>.<region>.aws.neon.tech/<db>?sslmode=require"

# Auth & Session Signing (min 32 chars random secret)
AUTH_SECRET="replace-with-32-byte-random-hex-secret"
# Optional: if omitted, first visit to /admin/login lets you claim the Super Admin account once
ADMIN_PASSCODE=""

# Transactional Email (Resend)
RESEND_API_KEY="re_..."
ADMIN_ALERT_EMAIL="dispatch@your-company.com"

# Google Maps JavaScript API & Places (optional for live Google Maps layer in /admin/map)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=""

# Analytics & Monitoring (optional)
NEXT_PUBLIC_GA4_MEASUREMENT_ID=""
NEXT_PUBLIC_GTM_ID=""
SENTRY_DSN=""

# Media Storage (Cloudinary, optional)
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""

# Canonical Site URL
NEXT_PUBLIC_SITE_URL="https://your-production-domain.com"
```

---

## 2. Neon PostgreSQL Schema & Migrations

The relational schema is defined in `db/schema.ts` and exported as PostgreSQL DDL in `drizzle/0001_initial.sql`.

```bash
# Push schema via Drizzle Kit (uses DATABASE_URL_UNPOOLED / DATABASE_URL)
npx drizzle-kit push

# Or execute raw SQL migration directly against Neon:
psql "$DATABASE_URL_UNPOOLED" -f drizzle/0001_initial.sql
```

When `DATABASE_URL` is not configured in preview/sandbox environments, the server automatically operates against its local transactional snapshot (`data/platform-store.json`) seeded by `db/seed-data.ts`.

---

## 3. Admin Portal First-Time Setup

1. Navigate to `/admin` (automatically redirects to `/admin/login`).
2. If `ADMIN_PASSCODE` is unset and no `super_admin` user exists yet, the login screen presents a **one-time Super Admin Claim** form to create your account using `scrypt` password hashing.
3. Once claimed, subsequent sessions use email + password sign-in or `ADMIN_PASSCODE` if configured in server environment secrets.

---

## 4. Multi-Company Custom Domain Routing

1. In `/admin/companies`, add or edit a company and set **Primary Domain** and **Alternate Domains** (comma-separated).
2. Point your DNS `A` / `CNAME` records to your deployment host.
3. `lib/company-resolver.ts` automatically resolves the incoming `Host` header to the matching tenant company and isolates branding, phone numbers, WhatsApp, email, services, SEO pages, and CRM leads.

---

## 5. Build & Start Production Server

```bash
npm install
npm run build
npm run start
```
