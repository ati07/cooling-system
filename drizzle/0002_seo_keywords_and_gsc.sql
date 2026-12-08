-- Incremental Migration 0002: SEO Keyword Management & Google Search Console Metrics
-- Compatible with Neon Serverless PostgreSQL (PostgreSQL 16+)

ALTER TABLE "page_seo"
  ADD COLUMN IF NOT EXISTS "related_keywords" jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "search_intent" text NOT NULL DEFAULT 'local_service';

CREATE TABLE IF NOT EXISTS "seo_keywords" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "keyword" text NOT NULL,
  "keyword_type" text NOT NULL DEFAULT 'secondary',
  "is_primary" boolean NOT NULL DEFAULT false,
  "search_intent" text NOT NULL DEFAULT 'local_service',
  "service_id" uuid REFERENCES "services"("id") ON DELETE SET NULL,
  "location_id" uuid REFERENCES "locations"("id") ON DELETE SET NULL,
  "locality_id" uuid REFERENCES "localities"("id") ON DELETE SET NULL,
  "brand_id" uuid REFERENCES "ac_brands"("id") ON DELETE SET NULL,
  "page_id" uuid REFERENCES "pages"("id") ON DELETE CASCADE,
  "notes" text DEFAULT '',
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "seo_keywords_company_page_idx"
  ON "seo_keywords" ("company_id", "page_id");
CREATE INDEX IF NOT EXISTS "seo_keywords_primary_idx"
  ON "seo_keywords" ("company_id", "is_primary");

CREATE TABLE IF NOT EXISTS "search_console_metrics" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "date" text NOT NULL,
  "page_path" text NOT NULL,
  "query" text NOT NULL,
  "clicks" integer NOT NULL DEFAULT 0,
  "impressions" integer NOT NULL DEFAULT 0,
  "ctr" double precision NOT NULL DEFAULT 0,
  "position" double precision NOT NULL DEFAULT 0,
  "source" text NOT NULL DEFAULT 'csv_import',
  "synced_at" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "gsc_metrics_company_date_idx"
  ON "search_console_metrics" ("company_id", "date");
CREATE INDEX IF NOT EXISTS "gsc_metrics_query_idx"
  ON "search_console_metrics" ("company_id", "query");
