/**
 * Seed script — pushes AirZento data into Neon PostgreSQL.
 * Run after `npm run db:push` (schema migration).
 *
 * Usage:  npm run db:seed
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { sql } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { buildInitialDataset } from '../src/db/seed-data';
import { TENANT } from '../src/config/tenant.config';

// ── Load .env from project root ───────────────────────────────────────────────
try {
  const content = readFileSync(join(process.cwd(), '.env'), 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !process.env[key]) process.env[key] = val;
  }
} catch {
  // .env not found — env vars must already be set
}

// ── Validate env ─────────────────────────────────────────────────────────────
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  console.error('❌  DATABASE_URL is not set. Check your .env file.');
  process.exit(1);
}

const TENANT_ID = TENANT.companyId;

// ── Helpers ───────────────────────────────────────────────────────────────────
function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function batchInsert<T>(
  label: string,
  rows: T[],
  inserter: (batch: T[]) => Promise<unknown>
) {
  if (rows.length === 0) {
    console.log(`  → ${label}: (none)`);
    return;
  }
  console.log(`  → ${label}: ${rows.length} rows`);
  for (const batch of chunk(rows, 50)) {
    await inserter(batch);
  }
}

// ── Connect ──────────────────────────────────────────────────────────────────
const http = neon(DB_URL);
const db = drizzle(http, { schema });

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const data = buildInitialDataset();

  const company = data.companies.find((c) => c.id === TENANT_ID);
  if (!company) throw new Error(`Tenant company (${TENANT_ID}) not found in seed data`);

  const maskedUrl = DB_URL!.replace(/:[^:@]+@/, ':***@');
  console.log(`\n🌱  Seeding ${company.name} — ${company.city}`);
  console.log(`    DB: ${maskedUrl}\n`);

  // 1 ── Company ───────────────────────────────────────────────────────────────
  console.log('1. Company');
  await db
    .insert(schema.companies)
    .values({
      id: company.id,
      name: company.name,
      slug: company.slug,
      tagline: company.tagline,
      logoUrl: company.logoUrl,
      faviconUrl: company.faviconUrl,
      description: company.description,
      primaryPhone: company.primaryPhone,
      secondaryPhone: company.secondaryPhone,
      whatsappNumber: company.whatsappNumber,
      whatsappDefaultMessage: company.whatsappDefaultMessage,
      email: company.email,
      address: company.address,
      city: company.city,
      state: company.state,
      pinCode: company.pinCode,
      country: company.country,
      googleMapsUrl: company.googleMapsUrl,
      latitude: company.latitude,
      longitude: company.longitude,
      operatingHours: company.operatingHours,
      emergencyAvailable: company.emergencyAvailable,
      gstNumber: company.gstNumber,
      registrationNumber: company.registrationNumber,
      primaryColor: company.primaryColor,
      secondaryColor: company.secondaryColor,
      isActive: company.isActive,
      isDefault: company.isDefault,
    })
    .onConflictDoUpdate({
      target: schema.companies.id,
      set: {
        name: company.name,
        tagline: company.tagline,
        description: company.description,
        primaryPhone: company.primaryPhone,
        secondaryPhone: company.secondaryPhone,
        whatsappNumber: company.whatsappNumber,
        whatsappDefaultMessage: company.whatsappDefaultMessage,
        email: company.email,
        address: company.address,
        city: company.city,
        state: company.state,
        pinCode: company.pinCode,
        googleMapsUrl: company.googleMapsUrl,
        latitude: company.latitude,
        longitude: company.longitude,
        operatingHours: company.operatingHours,
        logoUrl: company.logoUrl,
        faviconUrl: company.faviconUrl,
        primaryColor: company.primaryColor,
        secondaryColor: company.secondaryColor,
        updatedAt: new Date(),
      },
    });
  console.log('  → companies: 1 row');

  // 2 ── Company domains ───────────────────────────────────────────────────────
  console.log('2. Company domains');
  await batchInsert('company_domains', company.domains, async (batch) => {
    await db
      .insert(schema.companyDomains)
      .values(
        batch.map((domain, i) => ({
          companyId: company.id,
          domain,
          isPrimary: i === 0,
          verified: true,
        }))
      )
      .onConflictDoNothing();
  });

  // 3 ── Business settings ─────────────────────────────────────────────────────
  console.log('3. Business settings');
  await db
    .insert(schema.businessSettings)
    .values({ companyId: company.id })
    .onConflictDoNothing();
  console.log('  → business_settings: 1 row');

  // 4 ── AC types ──────────────────────────────────────────────────────────────
  console.log('4. AC types');
  const acTypes = data.acTypes.filter((t) => t.companyId === TENANT_ID);
  await batchInsert('ac_types', acTypes, async (batch) => {
    await db
      .insert(schema.acTypes)
      .values(
        batch.map((t) => ({
          id: t.id,
          companyId: t.companyId,
          name: t.name,
          slug: t.slug,
          category: t.category,
          description: t.description,
          isActive: t.isActive,
        }))
      )
      .onConflictDoNothing();
  });

  // 5 ── Services ──────────────────────────────────────────────────────────────
  console.log('5. Services');
  const services = data.services.filter((s) => s.companyId === TENANT_ID);
  await batchInsert('services', services, async (batch) => {
    await db
      .insert(schema.services)
      .values(
        batch.map((s) => ({
          id: s.id,
          companyId: s.companyId,
          name: s.name,
          slug: s.slug,
          shortDescription: s.shortDescription,
          fullDescription: s.fullDescription,
          startingPriceInr: s.startingPriceInr,
          estimatedDuration: s.estimatedDuration,
          warrantyText: s.warrantyText,
          category: s.category,
          imageUrl: s.imageUrl,
          checklist: s.checklist,
          isPublished: s.isPublished,
          sortOrder: s.sortOrder,
        }))
      )
      .onConflictDoNothing();
  });

  // 6 ── AC brands ─────────────────────────────────────────────────────────────
  console.log('6. AC brands');
  const brands = data.brands.filter((b) => b.companyId === TENANT_ID);
  await batchInsert('ac_brands', brands, async (batch) => {
    await db
      .insert(schema.acBrands)
      .values(
        batch.map((b) => ({
          id: b.id,
          companyId: b.companyId,
          name: b.name,
          slug: b.slug,
          logoUrl: b.logoUrl,
          description: b.description,
          supportedAcTypes: b.supportedAcTypes,
          commonProblems: b.commonProblems,
          officialAuthorized: b.officialAuthorized,
          isPublished: b.isPublished,
        }))
      )
      .onConflictDoNothing();
  });

  // 7 ── Locations ─────────────────────────────────────────────────────────────
  console.log('7. Locations');
  const locations = data.locations.filter((l) => l.companyId === TENANT_ID);
  await batchInsert('locations', locations, async (batch) => {
    await db
      .insert(schema.locations)
      .values(
        batch.map((l) => ({
          id: l.id,
          companyId: l.companyId,
          name: l.name,
          slug: l.slug,
          city: l.city,
          state: l.state,
          country: l.country,
          pinCode: l.pinCode,
          latitude: l.latitude,
          longitude: l.longitude,
          localAddress: l.localAddress,
          description: l.description,
          serviceCoverage: l.serviceCoverage,
          isServiceAvailable: l.isServiceAvailable,
          isPublished: l.isPublished,
        }))
      )
      .onConflictDoNothing();
  });

  // 8 ── Localities ────────────────────────────────────────────────────────────
  console.log('8. Localities');
  const localities = data.localities.filter((a) => a.companyId === TENANT_ID);
  await batchInsert('localities', localities, async (batch) => {
    await db
      .insert(schema.localities)
      .values(
        batch.map((a) => ({
          id: a.id,
          companyId: a.companyId,
          locationId: a.locationId,
          name: a.name,
          slug: a.slug,
          pinCode: a.pinCode,
          description: a.description,
          isPublished: a.isPublished,
        }))
      )
      .onConflictDoUpdate({
        target: schema.localities.id,
        set: { name: sql`excluded.name`, pinCode: sql`excluded.pin_code`, isPublished: sql`excluded.is_published` },
      });
  });

  // 9 ── Pages ─────────────────────────────────────────────────────────────────
  console.log('9. SEO pages');
  const pages = data.pages.filter((p) => p.companyId === TENANT_ID);
  await batchInsert('pages', pages, async (batch) => {
    await db
      .insert(schema.pages)
      .values(
        batch.map((p) => ({
          id: p.id,
          companyId: p.companyId,
          slug: p.slug,
          pageType: p.pageType,
          title: p.title,
          h1: p.h1,
          summary: p.summary,
          bodyMarkdown: p.bodyMarkdown,
          brandId: p.brandId,
          serviceId: p.serviceId,
          locationId: p.locationId,
          localityId: p.localityId,
          aeoAnswers: p.aeoAnswers,
          status: p.status,
          noindex: p.noindex,
          revisionNumber: p.revisionNumber,
        }))
      )
      .onConflictDoUpdate({
        target: schema.pages.id,
        set: {
          title: sql`excluded.title`,
          h1: sql`excluded.h1`,
          summary: sql`excluded.summary`,
          bodyMarkdown: sql`excluded.body_markdown`,
          aeoAnswers: sql`excluded.aeo_answers`,
          status: sql`excluded.status`,
          noindex: sql`excluded.noindex`,
          revisionNumber: sql`excluded.revision_number`,
          updatedAt: new Date(),
        },
      });
  });

  // 10 ── Page SEO ─────────────────────────────────────────────────────────────
  console.log('10. Page SEO metadata');
  await batchInsert('page_seo', pages, async (batch) => {
    await db
      .insert(schema.pageSeo)
      .values(
        batch.map((p) => ({
          companyId: p.companyId,
          pageId: p.id,
          seoTitle: p.seoTitle,
          metaDescription: p.metaDescription,
          focusKeyword: p.focusKeyword,
          secondaryKeywords: p.secondaryKeywords,
          relatedKeywords: p.relatedKeywords,
          searchIntent: p.searchIntent,
          canonicalUrl: p.canonicalUrl,
          ogTitle: p.ogTitle,
          ogDescription: p.ogDescription,
          ogImage: p.ogImage,
          robotsDirective: p.robotsDirective,
          schemaTypes: p.schemaTypes,
        }))
      )
      .onConflictDoUpdate({
        target: schema.pageSeo.pageId,
        set: {
          seoTitle: sql`excluded.seo_title`,
          metaDescription: sql`excluded.meta_description`,
          focusKeyword: sql`excluded.focus_keyword`,
          secondaryKeywords: sql`excluded.secondary_keywords`,
          relatedKeywords: sql`excluded.related_keywords`,
          searchIntent: sql`excluded.search_intent`,
          canonicalUrl: sql`excluded.canonical_url`,
          ogTitle: sql`excluded.og_title`,
          ogDescription: sql`excluded.og_description`,
          ogImage: sql`excluded.og_image`,
          robotsDirective: sql`excluded.robots_directive`,
        },
      });
  });

  // 11 ── SEO keywords ─────────────────────────────────────────────────────────
  console.log('11. SEO keywords');
  const seoKeywords = data.seoKeywords.filter((k) => k.companyId === TENANT_ID);
  await batchInsert('seo_keywords', seoKeywords, async (batch) => {
    await db
      .insert(schema.seoKeywords)
      .values(
        batch.map((k) => ({
          id: k.id,
          companyId: k.companyId,
          keyword: k.keyword,
          keywordType: k.keywordType,
          isPrimary: k.isPrimary,
          searchIntent: k.searchIntent,
          serviceId: k.serviceId,
          locationId: k.locationId,
          localityId: k.localityId,
          brandId: k.brandId,
          pageId: k.pageId,
          notes: k.notes,
        }))
      )
      .onConflictDoNothing();
  });

  // 12 ── Redirects ────────────────────────────────────────────────────────────
  console.log('12. Redirects');
  const redirects = data.redirects.filter((r) => r.companyId === TENANT_ID);
  await batchInsert('redirects', redirects, async (batch) => {
    await db
      .insert(schema.redirects)
      .values(
        batch.map((r) => ({
          id: r.id,
          companyId: r.companyId,
          fromSlug: r.fromSlug,
          toSlug: r.toSlug,
          statusCode: r.statusCode as 301 | 302,
        }))
      )
      .onConflictDoNothing();
  });

  // 13 ── FAQs ─────────────────────────────────────────────────────────────────
  console.log('13. FAQs');
  const faqs = data.faqs.filter((f) => f.companyId === TENANT_ID);
  console.log(`  → faqs: ${faqs.length} rows`);
  for (const f of faqs) {
    await db
      .insert(schema.faqs)
      .values({
        id: f.id,
        companyId: f.companyId,
        category: f.category,
        question: f.question,
        answer: f.answer,
        brandId: f.brandId,
        serviceId: f.serviceId,
        isPublished: f.isPublished,
        sortOrder: f.sortOrder,
      })
      .onConflictDoUpdate({
        target: schema.faqs.id,
        set: {
          category: f.category,
          question: f.question,
          answer: f.answer,
          isPublished: f.isPublished,
          sortOrder: f.sortOrder,
        },
      });
  }

  // 14 ── Testimonials ─────────────────────────────────────────────────────────
  console.log('14. Testimonials');
  const testimonials = data.testimonials.filter((t) => t.companyId === TENANT_ID);
  await batchInsert('testimonials', testimonials, async (batch) => {
    await db
      .insert(schema.testimonials)
      .values(
        batch.map((t) => ({
          id: t.id,
          companyId: t.companyId,
          customerName: t.customerName,
          customerRole: t.customerRole,
          city: t.city,
          serviceName: t.serviceName,
          rating: t.rating,
          quote: t.quote,
          isVerified: t.isVerified,
          isPublished: t.isPublished,
        }))
      )
      .onConflictDoNothing();
  });

  // 15 ── Blog posts ───────────────────────────────────────────────────────────
  console.log('15. Blog posts');
  const blogPosts = data.blogPosts.filter((b) => b.companyId === TENANT_ID);
  await batchInsert('blog_posts', blogPosts, async (batch) => {
    await db
      .insert(schema.blogPosts)
      .values(
        batch.map((b) => ({
          id: b.id,
          companyId: b.companyId,
          slug: b.slug,
          title: b.title,
          excerpt: b.excerpt,
          contentMarkdown: b.contentMarkdown,
          authorName: b.authorName,
          reviewerName: b.reviewerName,
          category: b.category,
          tags: b.tags,
          featuredImage: b.featuredImage,
          readingMinutes: b.readingMinutes,
          seoTitle: b.seoTitle,
          metaDescription: b.metaDescription,
          status: b.status,
          publishedAt: new Date(b.publishedAt),
          updatedAt: new Date(b.updatedAt),
        }))
      )
      .onConflictDoNothing();
  });

  // 16 ── Notification templates ───────────────────────────────────────────────
  console.log('16. Notification templates');
  const notifTemplates = data.notificationTemplates.filter((t) => t.companyId === TENANT_ID);
  await batchInsert('notification_templates', notifTemplates, async (batch) => {
    await db
      .insert(schema.notificationTemplates)
      .values(
        batch.map((t) => ({
          id: t.id,
          companyId: t.companyId,
          eventKey: t.eventKey,
          subject: t.subject,
          bodyTemplate: t.bodyTemplate,
          isActive: t.isActive,
        }))
      )
      .onConflictDoNothing();
  });

  // 17 ── Report schedules ─────────────────────────────────────────────────────
  console.log('17. Report schedules');
  const reportSchedules = data.reportSchedules.filter((r) => r.companyId === TENANT_ID);
  await batchInsert('report_schedules', reportSchedules, async (batch) => {
    await db
      .insert(schema.reportSchedules)
      .values(
        batch.map((r) => ({
          id: r.id,
          companyId: r.companyId,
          reportType: r.reportType,
          frequency: r.frequency as 'daily' | 'weekly' | 'monthly',
          recipientEmail: r.recipientEmail,
          format: r.format as 'csv' | 'xlsx' | 'pdf',
          isActive: r.isActive,
        }))
      )
      .onConflictDoNothing();
  });

  console.log(`\n✅  Seed complete! ${TENANT.companyName} is ready in Neon.\n`);
}

main().catch((err) => {
  console.error('\n❌  Seed failed:', err);
  process.exit(1);
});
