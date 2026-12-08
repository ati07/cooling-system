-- Initial PostgreSQL Migration for ClimaGrid Multi-Company AC Service Platform
-- Compatible with Neon Serverless PostgreSQL (PostgreSQL 16+)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "companies" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "tagline" text NOT NULL DEFAULT '',
  "logo_url" text DEFAULT '',
  "favicon_url" text DEFAULT '',
  "description" text NOT NULL DEFAULT '',
  "primary_phone" text NOT NULL,
  "secondary_phone" text DEFAULT '',
  "whatsapp_number" text NOT NULL,
  "whatsapp_default_message" text NOT NULL DEFAULT 'Hello, I would like to book an AC service.',
  "email" text NOT NULL,
  "address" text NOT NULL,
  "city" text NOT NULL,
  "state" text NOT NULL,
  "pin_code" text NOT NULL,
  "country" text NOT NULL DEFAULT 'India',
  "google_maps_url" text DEFAULT '',
  "latitude" double precision,
  "longitude" double precision,
  "operating_hours" text NOT NULL DEFAULT 'Mon–Sun: 08:00 AM – 09:00 PM',
  "emergency_available" boolean NOT NULL DEFAULT true,
  "gst_number" text DEFAULT '',
  "registration_number" text DEFAULT '',
  "primary_color" text NOT NULL DEFAULT '#3B82F6',
  "secondary_color" text NOT NULL DEFAULT '#22D3EE',
  "social_links" jsonb DEFAULT '{}'::jsonb,
  "seo_defaults" jsonb,
  "is_active" boolean NOT NULL DEFAULT true,
  "is_default" boolean NOT NULL DEFAULT false,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "companies_active_idx" ON "companies" ("is_active");

CREATE TABLE IF NOT EXISTS "company_domains" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "domain" text NOT NULL UNIQUE,
  "is_primary" boolean NOT NULL DEFAULT false,
  "verified" boolean NOT NULL DEFAULT false,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "company_domains_company_idx" ON "company_domains" ("company_id");

CREATE TABLE IF NOT EXISTS "business_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL UNIQUE REFERENCES "companies"("id") ON DELETE CASCADE,
  "auto_assign_leads" boolean NOT NULL DEFAULT true,
  "email_notifications_enabled" boolean NOT NULL DEFAULT true,
  "whatsapp_cta_enabled" boolean NOT NULL DEFAULT true,
  "captcha_enabled" boolean NOT NULL DEFAULT true,
  "data_retention_days" integer NOT NULL DEFAULT 365,
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "roles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text DEFAULT '',
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "permissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "code" text NOT NULL UNIQUE,
  "module" text NOT NULL,
  "description" text DEFAULT ''
);

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "password_hash" text NOT NULL,
  "role_id" uuid REFERENCES "roles"("id"),
  "is_super_admin" boolean NOT NULL DEFAULT false,
  "is_active" boolean NOT NULL DEFAULT true,
  "last_login_at" timestamp,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "user_company_roles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "role_id" uuid NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "user_company_unique_idx" ON "user_company_roles" ("user_id", "company_id");

CREATE TABLE IF NOT EXISTS "ac_types" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "category" text NOT NULL DEFAULT 'residential',
  "description" text NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "ac_types_company_slug_idx" ON "ac_types" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "services" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "short_description" text NOT NULL,
  "full_description" text NOT NULL,
  "starting_price_inr" integer,
  "estimated_duration" text DEFAULT '45–90 mins',
  "warranty_text" text DEFAULT '30-day service warranty',
  "category" text NOT NULL DEFAULT 'residential',
  "image_url" text DEFAULT '',
  "checklist" jsonb DEFAULT '[]'::jsonb,
  "is_published" boolean NOT NULL DEFAULT true,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "services_company_slug_idx" ON "services" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "ac_brands" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "logo_url" text DEFAULT '',
  "description" text NOT NULL,
  "supported_ac_types" jsonb DEFAULT '[]'::jsonb,
  "common_problems" jsonb DEFAULT '[]'::jsonb,
  "official_authorized" boolean NOT NULL DEFAULT false,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "ac_brands_company_slug_idx" ON "ac_brands" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "locations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "city" text NOT NULL,
  "state" text NOT NULL,
  "country" text NOT NULL DEFAULT 'India',
  "pin_code" text NOT NULL DEFAULT '',
  "latitude" double precision NOT NULL,
  "longitude" double precision NOT NULL,
  "local_address" text DEFAULT '',
  "description" text NOT NULL,
  "service_coverage" text NOT NULL DEFAULT '',
  "is_service_available" boolean NOT NULL DEFAULT true,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "locations_company_slug_idx" ON "locations" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "localities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "location_id" uuid NOT NULL REFERENCES "locations"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "pin_code" text NOT NULL,
  "description" text DEFAULT '',
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "localities_company_slug_idx" ON "localities" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "service_locations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "service_id" uuid NOT NULL REFERENCES "services"("id") ON DELETE CASCADE,
  "location_id" uuid NOT NULL REFERENCES "locations"("id") ON DELETE CASCADE,
  "is_active" boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "service_locations_unique_idx" ON "service_locations" ("company_id", "service_id", "location_id");

CREATE TABLE IF NOT EXISTS "brand_services" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "brand_id" uuid NOT NULL REFERENCES "ac_brands"("id") ON DELETE CASCADE,
  "service_id" uuid NOT NULL REFERENCES "services"("id") ON DELETE CASCADE,
  "is_active" boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS "brand_services_unique_idx" ON "brand_services" ("company_id", "brand_id", "service_id");

CREATE TABLE IF NOT EXISTS "pages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "slug" text NOT NULL,
  "page_type" text NOT NULL,
  "title" text NOT NULL,
  "h1" text NOT NULL,
  "summary" text NOT NULL,
  "body_markdown" text NOT NULL,
  "brand_id" uuid REFERENCES "ac_brands"("id") ON DELETE SET NULL,
  "service_id" uuid REFERENCES "services"("id") ON DELETE SET NULL,
  "location_id" uuid REFERENCES "locations"("id") ON DELETE SET NULL,
  "locality_id" uuid REFERENCES "localities"("id") ON DELETE SET NULL,
  "aeo_answers" jsonb DEFAULT '[]'::jsonb,
  "status" text NOT NULL DEFAULT 'published',
  "noindex" boolean NOT NULL DEFAULT false,
  "revision_number" integer NOT NULL DEFAULT 1,
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "pages_company_slug_idx" ON "pages" ("company_id", "slug");
CREATE INDEX IF NOT EXISTS "pages_status_idx" ON "pages" ("status");

CREATE TABLE IF NOT EXISTS "page_seo" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "page_id" uuid NOT NULL UNIQUE REFERENCES "pages"("id") ON DELETE CASCADE,
  "seo_title" text NOT NULL,
  "meta_description" text NOT NULL,
  "focus_keyword" text DEFAULT '',
  "secondary_keywords" jsonb DEFAULT '[]'::jsonb,
  "canonical_url" text DEFAULT '',
  "og_title" text DEFAULT '',
  "og_description" text DEFAULT '',
  "og_image" text DEFAULT '',
  "robots_directive" text NOT NULL DEFAULT 'index, follow',
  "schema_types" jsonb DEFAULT '["HVACBusiness","Service"]'::jsonb,
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "redirects" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "from_slug" text NOT NULL,
  "to_slug" text NOT NULL,
  "status_code" integer NOT NULL DEFAULT 301,
  "created_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "redirects_company_from_idx" ON "redirects" ("company_id", "from_slug");

CREATE TABLE IF NOT EXISTS "faqs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "category" text NOT NULL DEFAULT 'general',
  "question" text NOT NULL,
  "answer" text NOT NULL,
  "brand_id" uuid REFERENCES "ac_brands"("id") ON DELETE SET NULL,
  "service_id" uuid REFERENCES "services"("id") ON DELETE SET NULL,
  "is_published" boolean NOT NULL DEFAULT true,
  "sort_order" integer NOT NULL DEFAULT 0,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "testimonials" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "customer_name" text NOT NULL,
  "customer_role" text DEFAULT 'Homeowner',
  "city" text NOT NULL,
  "service_name" text NOT NULL,
  "rating" integer NOT NULL DEFAULT 5,
  "quote" text NOT NULL,
  "is_verified" boolean NOT NULL DEFAULT true,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "blog_posts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "excerpt" text NOT NULL,
  "content_markdown" text NOT NULL,
  "author_name" text NOT NULL,
  "reviewer_name" text NOT NULL,
  "category" text NOT NULL,
  "tags" jsonb DEFAULT '[]'::jsonb,
  "featured_image" text DEFAULT '/images/service-deep-cleaning.jpg',
  "reading_minutes" integer NOT NULL DEFAULT 5,
  "seo_title" text NOT NULL,
  "meta_description" text NOT NULL,
  "status" text NOT NULL DEFAULT 'published',
  "published_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "blog_posts_company_slug_idx" ON "blog_posts" ("company_id", "slug");

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "alt_text" text NOT NULL,
  "mime_type" text NOT NULL DEFAULT 'image/jpeg',
  "width" integer,
  "height" integer,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "visitors" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "anonymous_id" text NOT NULL,
  "city" text DEFAULT 'Unknown',
  "state" text DEFAULT 'Unknown',
  "country" text DEFAULT 'India',
  "latitude" double precision,
  "longitude" double precision,
  "visit_count" integer NOT NULL DEFAULT 1,
  "first_seen_at" timestamp NOT NULL DEFAULT now(),
  "last_seen_at" timestamp NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "visitors_company_anon_idx" ON "visitors" ("company_id", "anonymous_id");

CREATE TABLE IF NOT EXISTS "visitor_sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "visitor_id" uuid NOT NULL REFERENCES "visitors"("id") ON DELETE CASCADE,
  "session_token" text NOT NULL UNIQUE,
  "landing_page" text NOT NULL,
  "referrer" text DEFAULT 'direct',
  "traffic_source" text NOT NULL DEFAULT 'Direct',
  "device" text NOT NULL DEFAULT 'Desktop',
  "browser" text NOT NULL DEFAULT 'Chrome',
  "os" text NOT NULL DEFAULT 'Windows',
  "city" text DEFAULT 'Lucknow',
  "state" text DEFAULT 'Uttar Pradesh',
  "country" text DEFAULT 'India',
  "duration_seconds" integer NOT NULL DEFAULT 0,
  "page_view_count" integer NOT NULL DEFAULT 1,
  "is_active" boolean NOT NULL DEFAULT true,
  "started_at" timestamp NOT NULL DEFAULT now(),
  "last_activity_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "sessions_company_started_idx" ON "visitor_sessions" ("company_id", "started_at");

CREATE TABLE IF NOT EXISTS "activity_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "visitor_id" uuid REFERENCES "visitors"("id") ON DELETE SET NULL,
  "session_id" uuid REFERENCES "visitor_sessions"("id") ON DELETE SET NULL,
  "lead_id" uuid,
  "event_name" text NOT NULL,
  "page_url" text NOT NULL,
  "page_title" text DEFAULT '',
  "element_name" text DEFAULT '',
  "referrer" text DEFAULT '',
  "traffic_source" text DEFAULT 'Direct',
  "device" text DEFAULT 'Desktop',
  "browser" text DEFAULT 'Chrome',
  "os" text DEFAULT 'Windows',
  "city" text DEFAULT 'Lucknow',
  "state" text DEFAULT 'Uttar Pradesh',
  "country" text DEFAULT 'India',
  "latitude" double precision,
  "longitude" double precision,
  "occurred_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "activity_events_company_time_idx" ON "activity_events" ("company_id", "occurred_at");
CREATE INDEX IF NOT EXISTS "activity_events_name_idx" ON "activity_events" ("event_name");

CREATE TABLE IF NOT EXISTS "visitor_consents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "anonymous_id" text NOT NULL,
  "analytics_allowed" boolean NOT NULL DEFAULT true,
  "geolocation_allowed" boolean NOT NULL DEFAULT false,
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "leads" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "lead_code" text NOT NULL UNIQUE,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "customer_name" text NOT NULL,
  "phone" text NOT NULL,
  "whatsapp" text DEFAULT '',
  "email" text DEFAULT '',
  "city" text NOT NULL,
  "locality" text DEFAULT '',
  "pin_code" text DEFAULT '',
  "ac_brand" text DEFAULT '',
  "ac_type" text DEFAULT '',
  "requested_service" text NOT NULL,
  "problem_description" text DEFAULT '',
  "preferred_date" text DEFAULT '',
  "preferred_time" text DEFAULT '',
  "source" text NOT NULL DEFAULT 'booking_form',
  "landing_page" text DEFAULT '/',
  "assigned_staff" text DEFAULT 'Unassigned',
  "status" text NOT NULL DEFAULT 'New',
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "leads_company_status_idx" ON "leads" ("company_id", "status");
CREATE INDEX IF NOT EXISTS "leads_created_idx" ON "leads" ("created_at");

CREATE TABLE IF NOT EXISTS "lead_notes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "lead_id" uuid NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "author_name" text NOT NULL,
  "note" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "lead_assignments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "lead_id" uuid NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "staff_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "staff_name" text NOT NULL,
  "assigned_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "appointments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "lead_id" uuid NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "scheduled_date" text NOT NULL,
  "scheduled_slot" text NOT NULL,
  "technician_name" text DEFAULT 'Unassigned',
  "status" text NOT NULL DEFAULT 'Scheduled',
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "follow_ups" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "lead_id" uuid NOT NULL REFERENCES "leads"("id") ON DELETE CASCADE,
  "due_at" timestamp NOT NULL,
  "reminder_note" text NOT NULL,
  "completed" boolean NOT NULL DEFAULT false,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "notification_templates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "event_key" text NOT NULL,
  "subject" text NOT NULL,
  "body_template" text NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "email_notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "lead_id" uuid REFERENCES "leads"("id") ON DELETE SET NULL,
  "recipient" text NOT NULL,
  "subject" text NOT NULL,
  "provider" text NOT NULL DEFAULT 'resend',
  "status" text NOT NULL DEFAULT 'queued',
  "error_message" text DEFAULT '',
  "sent_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "actor_email" text NOT NULL,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text DEFAULT '',
  "details" jsonb DEFAULT '{}'::jsonb,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "integrations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "provider" text NOT NULL,
  "enabled" boolean NOT NULL DEFAULT false,
  "config" jsonb DEFAULT '{}'::jsonb,
  "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "reports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "report_type" text NOT NULL,
  "format" text NOT NULL,
  "date_range" text NOT NULL,
  "generated_by" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "report_schedules" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
  "report_type" text NOT NULL,
  "frequency" text NOT NULL,
  "recipient_email" text NOT NULL,
  "format" text NOT NULL DEFAULT 'pdf',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp NOT NULL DEFAULT now()
);
