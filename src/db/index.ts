import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import * as schema from './schema';
import { buildInitialDataset } from './seed-data';
import type {
  PlatformDataset,
  SearchConsoleMetricRecord,
  SeoKeywordRecord,
  SeoPageRecord,
} from '@/lib/types';

// Neon Drizzle client (activated automatically when DATABASE_URL is configured)
export function getNeonDb() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export function isNeonConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'platform-store.json');

declare global {
  var _climaDatasetCache: PlatformDataset | undefined;
}

function normalizeDataset(parsed: PlatformDataset): { dataset: PlatformDataset; changed: boolean } {
  let changed = false;
  const seeded = buildInitialDataset();

  if (!Array.isArray(parsed.seoKeywords)) {
    parsed.seoKeywords = seeded.seoKeywords;
    changed = true;
  }
  if (!Array.isArray(parsed.searchConsoleMetrics)) {
    parsed.searchConsoleMetrics = [];
    changed = true;
  }
  if (Array.isArray(parsed.services)) {
    for (const svc of seeded.services) {
      if (!parsed.services.some((s) => s.companyId === svc.companyId && s.slug === svc.slug)) {
        parsed.services.push(svc);
        changed = true;
      }
    }
  }
  if (Array.isArray(parsed.brands)) {
    for (const br of seeded.brands) {
      if (!parsed.brands.some((b) => b.companyId === br.companyId && b.slug === br.slug)) {
        parsed.brands.push(br);
        changed = true;
      }
    }
  }
  if (Array.isArray(parsed.locations)) {
    for (const loc of seeded.locations) {
      if (!parsed.locations.some((l) => l.companyId === loc.companyId && l.slug === loc.slug)) {
        parsed.locations.push(loc);
        changed = true;
      }
    }
  }
  if (Array.isArray(parsed.localities)) {
    for (const area of seeded.localities) {
      if (!parsed.localities.some((a) => a.companyId === area.companyId && a.slug === area.slug)) {
        parsed.localities.push(area);
        changed = true;
      }
    }
  }
  if (Array.isArray(parsed.pages)) {
    for (const pg of seeded.pages) {
      if (!parsed.pages.some((p) => p.companyId === pg.companyId && p.slug === pg.slug)) {
        parsed.pages.push(pg);
        changed = true;
      }
    }
    for (const p of parsed.pages) {
      if (!Array.isArray(p.relatedKeywords)) {
        p.relatedKeywords = [];
        changed = true;
      }
      if (!p.searchIntent) {
        p.searchIntent = 'local_service';
        changed = true;
      }
    }
  }
  if (Array.isArray(parsed.redirects)) {
    for (const redir of seeded.redirects) {
      if (!parsed.redirects.some((r) => r.companyId === redir.companyId && r.fromSlug === redir.fromSlug)) {
        parsed.redirects.push(redir);
        changed = true;
      }
    }
  }
  for (const kw of seeded.seoKeywords) {
    const exists = parsed.seoKeywords.some(
      (k) =>
        k.companyId === kw.companyId &&
        k.pageId === kw.pageId &&
        k.keyword.toLowerCase() === kw.keyword.toLowerCase()
    );
    if (!exists) {
      const pageHasPrimary =
        kw.isPrimary &&
        kw.pageId &&
        parsed.seoKeywords.some(
          (k) => k.companyId === kw.companyId && k.pageId === kw.pageId && k.isPrimary
        );
      if (!pageHasPrimary) {
        parsed.seoKeywords.push(kw);
        changed = true;
      }
    }
  }
  return { dataset: parsed, changed };
}

function loadFromDisk(): PlatformDataset {
  if (globalThis._climaDatasetCache) {
    return globalThis._climaDatasetCache;
  }
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PlatformDataset;
      if (parsed && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
        const { dataset, changed } = normalizeDataset(parsed);
        globalThis._climaDatasetCache = dataset;
        if (changed) saveToDisk(dataset);
        return dataset;
      }
    }
  } catch (err) {
    console.warn('Initializing fresh platform store:', err);
  }
  const seeded = buildInitialDataset();
  saveToDisk(seeded);
  return seeded;
}

function saveToDisk(data: PlatformDataset): void {
  globalThis._climaDatasetCache = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist store snapshot:', err);
  }
}

export async function readStore(): Promise<PlatformDataset> {
  return loadFromDisk();
}

export async function mutateStore<T>(
  mutator: (data: PlatformDataset) => T | Promise<T>
): Promise<T> {
  const current = loadFromDisk();
  const result = await mutator(current);
  saveToDisk(current);
  return result;
}

// Best-effort Drizzle persistence helpers when Neon DATABASE_URL is configured
export async function syncSeoPageToNeon(page: SeoPageRecord): Promise<void> {
  const db = getNeonDb();
  if (!db) return;
  try {
    await db
      .insert(schema.pages)
      .values({
        id: page.id,
        companyId: page.companyId,
        slug: page.slug,
        pageType: page.pageType,
        title: page.title,
        h1: page.h1,
        summary: page.summary,
        bodyMarkdown: page.bodyMarkdown,
        brandId: page.brandId,
        serviceId: page.serviceId,
        locationId: page.locationId,
        localityId: page.localityId,
        aeoAnswers: page.aeoAnswers,
        status: page.status,
        noindex: page.noindex,
        revisionNumber: page.revisionNumber,
      })
      .onConflictDoUpdate({
        target: schema.pages.id,
        set: {
          slug: page.slug,
          title: page.title,
          h1: page.h1,
          summary: page.summary,
          bodyMarkdown: page.bodyMarkdown,
          brandId: page.brandId,
          serviceId: page.serviceId,
          locationId: page.locationId,
          localityId: page.localityId,
          status: page.status,
          noindex: page.noindex,
          revisionNumber: page.revisionNumber,
          updatedAt: new Date(),
        },
      });

    await db
      .insert(schema.pageSeo)
      .values({
        companyId: page.companyId,
        pageId: page.id,
        seoTitle: page.seoTitle,
        metaDescription: page.metaDescription,
        focusKeyword: page.focusKeyword,
        secondaryKeywords: page.secondaryKeywords,
        relatedKeywords: page.relatedKeywords,
        searchIntent: page.searchIntent,
        canonicalUrl: page.canonicalUrl,
        ogTitle: page.ogTitle,
        ogDescription: page.ogDescription,
        ogImage: page.ogImage,
        robotsDirective: page.robotsDirective,
        schemaTypes: page.schemaTypes,
      })
      .onConflictDoUpdate({
        target: schema.pageSeo.pageId,
        set: {
          seoTitle: page.seoTitle,
          metaDescription: page.metaDescription,
          focusKeyword: page.focusKeyword,
          secondaryKeywords: page.secondaryKeywords,
          relatedKeywords: page.relatedKeywords,
          searchIntent: page.searchIntent,
          canonicalUrl: page.canonicalUrl,
          ogTitle: page.ogTitle,
          ogDescription: page.ogDescription,
          ogImage: page.ogImage,
          robotsDirective: page.robotsDirective,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    console.warn('Neon syncSeoPageToNeon skipped/failed:', err);
  }
}

export async function syncSeoKeywordToNeon(kw: SeoKeywordRecord): Promise<void> {
  const db = getNeonDb();
  if (!db) return;
  try {
    await db
      .insert(schema.seoKeywords)
      .values({
        id: kw.id,
        companyId: kw.companyId,
        keyword: kw.keyword,
        keywordType: kw.keywordType,
        isPrimary: kw.isPrimary,
        searchIntent: kw.searchIntent,
        serviceId: kw.serviceId,
        locationId: kw.locationId,
        localityId: kw.localityId,
        brandId: kw.brandId,
        pageId: kw.pageId,
        notes: kw.notes,
      })
      .onConflictDoUpdate({
        target: schema.seoKeywords.id,
        set: {
          keyword: kw.keyword,
          keywordType: kw.keywordType,
          isPrimary: kw.isPrimary,
          searchIntent: kw.searchIntent,
          serviceId: kw.serviceId,
          locationId: kw.locationId,
          localityId: kw.localityId,
          brandId: kw.brandId,
          pageId: kw.pageId,
          notes: kw.notes,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    console.warn('Neon syncSeoKeywordToNeon skipped/failed:', err);
  }
}

export async function deleteSeoKeywordFromNeon(id: string): Promise<void> {
  const db = getNeonDb();
  if (!db) return;
  try {
    await db.delete(schema.seoKeywords).where(eq(schema.seoKeywords.id, id));
  } catch (err) {
    console.warn('Neon deleteSeoKeywordFromNeon skipped/failed:', err);
  }
}

export async function syncSearchConsoleMetricsToNeon(
  rows: SearchConsoleMetricRecord[]
): Promise<void> {
  const db = getNeonDb();
  if (!db || rows.length === 0) return;
  try {
    await db.insert(schema.searchConsoleMetrics).values(
      rows.map((r) => ({
        id: r.id,
        companyId: r.companyId,
        date: r.date,
        pagePath: r.pagePath,
        query: r.query,
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
        source: r.source,
      }))
    );
  } catch (err) {
    console.warn('Neon syncSearchConsoleMetricsToNeon skipped/failed:', err);
  }
}

