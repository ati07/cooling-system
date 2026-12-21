import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import {
  deleteSeoKeywordFromNeon,
  mutateStore,
  readStore,
  syncSeoKeywordToNeon,
  syncSeoPageToNeon,
} from '@/db';
import { canAccessCompany, getSessionFromRequest, hashPassword } from '@/lib/auth';
import {
  applySinglePrimaryKeywordRule,
  buildCanonicalUrl,
  buildDynamicPageContent,
  generateFlatSeoSlug,
  inferSearchIntent,
  normalizeSlug,
  validateSeoSlug,
} from '@/lib/seo-engine';
import { seoKeywordSchema, seoPageCreateSchema } from '@/lib/validation';
import { TENANT } from '@/config/tenant.config';
import type {
  SearchIntent,
  SeoKeywordRecord,
  SeoPageRecord,
  ServiceJobRecord,
  ServiceJobStatus,
  ServiceJobPaymentStatus,
} from '@/lib/types';

function syncPageKeywordsFromArray(
  data: { seoKeywords: SeoKeywordRecord[] },
  page: SeoPageRecord,
  nowIso: string
) {
  const pageKws = data.seoKeywords.filter(
    (k) => k.companyId === page.companyId && k.pageId === page.id
  );
  const primary = pageKws.find((k) => k.isPrimary);
  if (primary) {
    page.focusKeyword = primary.keyword;
  }
  page.secondaryKeywords = pageKws
    .filter((k) => !k.isPrimary && k.keywordType === 'secondary')
    .map((k) => k.keyword);
  page.relatedKeywords = pageKws
    .filter((k) => !k.isPrimary && k.keywordType === 'related')
    .map((k) => k.keyword);
  page.updatedAt = nowIso;
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { entity, action, companyId, payload } = body as {
      entity: string;
      action: 'create' | 'update' | 'delete';
      companyId: string;
      payload: Record<string, unknown>;
    };

    if (entity !== 'user' && !canAccessCompany(session, companyId)) {
      return NextResponse.json({ error: 'Forbidden company scope' }, { status: 403 });
    }

    const nowIso = new Date().toISOString();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;

    if (entity === 'seo_page') {
      const store = await readStore();
      const companySlugs = store.pages
        .filter((p) => p.companyId === companyId)
        .map((p) => p.slug);

      if (action === 'create') {
        const company = store.companies.find((c) => c.id === companyId);
        if (!company) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

        const svcObj = payload.serviceId
          ? store.services.find((s) => s.id === payload.serviceId)
          : undefined;
        const brandObj = payload.brandId
          ? store.brands.find((b) => b.id === payload.brandId)
          : undefined;
        const locObj = payload.locationId
          ? store.locations.find((l) => l.id === payload.locationId)
          : undefined;
        const areaObj = payload.localityId
          ? store.localities.find((a) => a.id === payload.localityId)
          : undefined;

        const fallbackH1 =
          String(payload.h1 || '').trim() ||
          `${brandObj ? `${brandObj.name} ` : ''}${svcObj?.name || 'AC Service'} Service Center in ${
            areaObj ? `${areaObj.name}, ` : ''
          }${locObj?.city || company.city}`;

        const richCopy = buildDynamicPageContent({
          company,
          service: svcObj,
          brand: brandObj,
          location: locObj,
          locality: areaObj,
          h1: fallbackH1,
        });

        const parsed = seoPageCreateSchema.safeParse({
          ...payload,
          companyId,
          title: payload.title || fallbackH1,
          h1: fallbackH1,
          summary: payload.summary || richCopy.summary,
          bodyMarkdown: payload.bodyMarkdown || richCopy.bodyMarkdown,
          seoTitle: payload.seoTitle || richCopy.seoTitle,
          metaDescription: payload.metaDescription || richCopy.metaDescription,
        });

        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || 'Invalid SEO page payload' },
            { status: 400 }
          );
        }
        const check = validateSeoSlug(parsed.data.slug, companySlugs);
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }

        const created = await mutateStore((data) => {
          const pageId = crypto.randomUUID();
          const canonical =
            parsed.data.canonicalUrl?.trim() || `/${check.normalized}/`;
          const page: SeoPageRecord = {
            id: pageId,
            companyId,
            slug: check.normalized,
            pageType: parsed.data.pageType,
            title: parsed.data.title,
            h1: parsed.data.h1,
            summary: parsed.data.summary,
            bodyMarkdown: parsed.data.bodyMarkdown,
            brandId: parsed.data.brandId,
            serviceId: parsed.data.serviceId,
            locationId: parsed.data.locationId,
            localityId: parsed.data.localityId,
            aeoAnswers: Array.isArray(payload.aeoAnswers) && payload.aeoAnswers.length > 0
              ? (payload.aeoAnswers as { question: string; answer: string }[])
              : richCopy.aeoAnswers,
            status: parsed.data.status,
            noindex: parsed.data.noindex,
            revisionNumber: 1,
            seoTitle: parsed.data.seoTitle,
            metaDescription: parsed.data.metaDescription,
            focusKeyword: parsed.data.focusKeyword,
            secondaryKeywords: parsed.data.secondaryKeywords,
            relatedKeywords: parsed.data.relatedKeywords,
            searchIntent: parsed.data.searchIntent,
            canonicalUrl: canonical,
            ogTitle: parsed.data.seoTitle,
            ogDescription: parsed.data.metaDescription,
            ogImage: svcObj?.imageUrl || '/images/hero-ac-technician.jpg',
            robotsDirective: parsed.data.noindex ? 'noindex, follow' : 'index, follow',
            schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          data.pages.unshift(page);

          if (page.focusKeyword) {
            const pk: SeoKeywordRecord = {
              id: crypto.randomUUID(),
              companyId,
              keyword: page.focusKeyword,
              keywordType: 'primary',
              isPrimary: true,
              searchIntent: page.searchIntent,
              serviceId: page.serviceId,
              locationId: page.locationId,
              localityId: page.localityId,
              brandId: page.brandId,
              pageId: page.id,
              notes: 'Assigned on page creation',
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            data.seoKeywords = [pk, ...applySinglePrimaryKeywordRule(data.seoKeywords, pk)];
          }

          data.auditLogs.unshift({
            id: crypto.randomUUID(),
            companyId,
            actorEmail: session.email,
            action: 'SEO_PAGE_CREATED',
            entityType: 'page',
            entityId: page.id,
            details: { slug: page.slug },
            createdAt: nowIso,
          });
          return page;
        });

        await syncSeoPageToNeon(created);
        return NextResponse.json({ ok: true, item: created }, { status: 201 });
      }

      if (action === 'update') {
        const id = String(payload.id || '');
        const existing = store.pages.find((p) => p.id === id && p.companyId === companyId);
        if (!existing) return NextResponse.json({ error: 'Page not found' }, { status: 404 });

        const nextSlug = payload.slug ? normalizeSlug(String(payload.slug)) : existing.slug;
        if (nextSlug !== existing.slug) {
          const check = validateSeoSlug(nextSlug, companySlugs, existing.slug);
          if (!check.valid) {
            return NextResponse.json({ error: check.error }, { status: 400 });
          }
        }

        const updated = await mutateStore((data) => {
          const target = data.pages.find((p) => p.id === id && p.companyId === companyId);
          if (!target) return null;
          const oldSlug = target.slug;
          if (nextSlug !== oldSlug) {
            target.slug = nextSlug;
            target.canonicalUrl = `/${nextSlug}/`;
            if (!data.redirects.some((r) => r.companyId === companyId && r.fromSlug === oldSlug)) {
              data.redirects.unshift({
                id: crypto.randomUUID(),
                companyId,
                fromSlug: oldSlug,
                toSlug: nextSlug,
                statusCode: 301,
                createdAt: nowIso,
              });
            }
          }
          if (typeof payload.title === 'string' && payload.title.trim()) {
            target.title = payload.title.trim();
          }
          if (typeof payload.h1 === 'string' && payload.h1.trim()) {
            target.h1 = payload.h1.trim();
          }
          if (typeof payload.summary === 'string' && payload.summary.trim()) {
            target.summary = payload.summary.trim();
          }
          if (typeof payload.bodyMarkdown === 'string' && payload.bodyMarkdown.trim()) {
            target.bodyMarkdown = payload.bodyMarkdown.trim();
          }
          if (typeof payload.seoTitle === 'string' && payload.seoTitle.trim()) {
            target.seoTitle = payload.seoTitle.trim();
            target.ogTitle = payload.seoTitle.trim();
          }
          if (typeof payload.metaDescription === 'string' && payload.metaDescription.trim()) {
            target.metaDescription = payload.metaDescription.trim();
            target.ogDescription = payload.metaDescription.trim();
          }
          if (typeof payload.canonicalUrl === 'string') {
            const rawCan = payload.canonicalUrl.trim();
            target.canonicalUrl = rawCan || `/${target.slug}/`;
          }
          if (typeof payload.searchIntent === 'string') {
            target.searchIntent = payload.searchIntent as SearchIntent;
          }
          if (typeof payload.focusKeyword === 'string') {
            const nextPrimary = payload.focusKeyword.trim();
            target.focusKeyword = nextPrimary;
            if (nextPrimary) {
              const existingPrimary = data.seoKeywords.find(
                (k) => k.companyId === companyId && k.pageId === target.id && k.isPrimary
              );
              if (existingPrimary) {
                existingPrimary.keyword = nextPrimary;
                existingPrimary.searchIntent = target.searchIntent;
                existingPrimary.updatedAt = nowIso;
              } else {
                const pk: SeoKeywordRecord = {
                  id: crypto.randomUUID(),
                  companyId,
                  keyword: nextPrimary,
                  keywordType: 'primary',
                  isPrimary: true,
                  searchIntent: target.searchIntent,
                  serviceId: target.serviceId,
                  locationId: target.locationId,
                  localityId: target.localityId,
                  brandId: target.brandId,
                  pageId: target.id,
                  notes: 'Primary keyword from page editor',
                  createdAt: nowIso,
                  updatedAt: nowIso,
                };
                data.seoKeywords = [pk, ...applySinglePrimaryKeywordRule(data.seoKeywords, pk)];
              }
            }
          }
          if (Array.isArray(payload.secondaryKeywords)) {
            target.secondaryKeywords = payload.secondaryKeywords
              .map((s) => String(s).trim())
              .filter(Boolean);
          }
          if (Array.isArray(payload.relatedKeywords)) {
            target.relatedKeywords = payload.relatedKeywords
              .map((s) => String(s).trim())
              .filter(Boolean);
          }
          if (payload.serviceId !== undefined) {
            target.serviceId = payload.serviceId ? String(payload.serviceId) : null;
          }
          if (payload.locationId !== undefined) {
            target.locationId = payload.locationId ? String(payload.locationId) : null;
          }
          if (payload.localityId !== undefined) {
            target.localityId = payload.localityId ? String(payload.localityId) : null;
          }
          if (payload.brandId !== undefined) {
            target.brandId = payload.brandId ? String(payload.brandId) : null;
          }
          if (payload.status) target.status = payload.status as typeof target.status;
          if (typeof payload.noindex === 'boolean') {
            target.noindex = payload.noindex;
            target.robotsDirective = payload.noindex ? 'noindex, follow' : 'index, follow';
          }
          target.revisionNumber += 1;
          target.updatedAt = nowIso;

          data.auditLogs.unshift({
            id: crypto.randomUUID(),
            companyId,
            actorEmail: session.email,
            action: 'SEO_PAGE_UPDATED',
            entityType: 'page',
            entityId: target.id,
            details: { slug: target.slug, revision: target.revisionNumber },
            createdAt: nowIso,
          });
          return target;
        });

        if (updated) await syncSeoPageToNeon(updated);
        return NextResponse.json({ ok: true, item: updated });
      }

      if (action === 'delete') {
        const id = String(payload.id || '');
        await mutateStore((data) => {
          data.pages = data.pages.filter((p) => !(p.id === id && p.companyId === companyId));
          data.seoKeywords = data.seoKeywords.filter(
            (k) => !(k.pageId === id && k.companyId === companyId)
          );
        });
        return NextResponse.json({ ok: true });
      }
    }

    if (entity === 'seo_keyword') {
      if (action === 'create') {
        const parsed = seoKeywordSchema.safeParse({ ...payload, companyId });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.issues[0]?.message || 'Invalid keyword data' },
            { status: 400 }
          );
        }

        const isPrimary = parsed.data.isPrimary || parsed.data.keywordType === 'primary';
        if (isPrimary && !parsed.data.pageId) {
          return NextResponse.json(
            { error: 'A Primary keyword must be assigned to a Target Page.' },
            { status: 400 }
          );
        }

        const created = await mutateStore((data) => {
          const item: SeoKeywordRecord = {
            id: crypto.randomUUID(),
            companyId,
            keyword: parsed.data.keyword,
            keywordType: isPrimary ? 'primary' : parsed.data.keywordType,
            isPrimary,
            searchIntent: parsed.data.searchIntent,
            serviceId: parsed.data.serviceId,
            locationId: parsed.data.locationId,
            localityId: parsed.data.localityId,
            brandId: parsed.data.brandId,
            pageId: parsed.data.pageId,
            notes: parsed.data.notes,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          data.seoKeywords = [item, ...applySinglePrimaryKeywordRule(data.seoKeywords, item)];

          if (item.pageId) {
            const linkedPage = data.pages.find(
              (p) => p.id === item.pageId && p.companyId === companyId
            );
            if (linkedPage) {
              syncPageKeywordsFromArray(data, linkedPage, nowIso);
            }
          }

          data.auditLogs.unshift({
            id: crypto.randomUUID(),
            companyId,
            actorEmail: session.email,
            action: 'SEO_KEYWORD_CREATED',
            entityType: 'seo_keyword',
            entityId: item.id,
            details: { keyword: item.keyword, isPrimary: item.isPrimary },
            createdAt: nowIso,
          });
          return item;
        });

        await syncSeoKeywordToNeon(created);
        return NextResponse.json({ ok: true, item: created }, { status: 201 });
      }

      if (action === 'update') {
        const id = String(payload.id || '');
        const updated = await mutateStore((data) => {
          const item = data.seoKeywords.find((k) => k.id === id && k.companyId === companyId);
          if (!item) return null;

          if (typeof payload.keyword === 'string' && payload.keyword.trim()) {
            item.keyword = payload.keyword.trim();
          }
          if (typeof payload.searchIntent === 'string') {
            item.searchIntent = payload.searchIntent as SearchIntent;
          }
          if (payload.serviceId !== undefined) {
            item.serviceId = payload.serviceId ? String(payload.serviceId) : null;
          }
          if (payload.locationId !== undefined) {
            item.locationId = payload.locationId ? String(payload.locationId) : null;
          }
          if (payload.localityId !== undefined) {
            item.localityId = payload.localityId ? String(payload.localityId) : null;
          }
          if (payload.brandId !== undefined) {
            item.brandId = payload.brandId ? String(payload.brandId) : null;
          }
          if (payload.pageId !== undefined) {
            item.pageId = payload.pageId ? String(payload.pageId) : null;
          }
          if (typeof payload.notes === 'string') item.notes = payload.notes;

          const nextIsPrimary =
            typeof payload.isPrimary === 'boolean'
              ? payload.isPrimary
              : payload.keywordType === 'primary'
              ? true
              : item.isPrimary;
          item.isPrimary = nextIsPrimary;
          item.keywordType = nextIsPrimary
            ? 'primary'
            : ((payload.keywordType as SeoKeywordRecord['keywordType']) ||
                (item.keywordType === 'primary' ? 'secondary' : item.keywordType));
          item.updatedAt = nowIso;

          data.seoKeywords = applySinglePrimaryKeywordRule(data.seoKeywords, item);

          if (item.pageId) {
            const linkedPage = data.pages.find(
              (p) => p.id === item.pageId && p.companyId === companyId
            );
            if (linkedPage) syncPageKeywordsFromArray(data, linkedPage, nowIso);
          }

          return item;
        });

        if (!updated) return NextResponse.json({ error: 'Keyword not found' }, { status: 404 });
        await syncSeoKeywordToNeon(updated);
        return NextResponse.json({ ok: true, item: updated });
      }

      if (action === 'delete') {
        const id = String(payload.id || '');
        await mutateStore((data) => {
          const existing = data.seoKeywords.find((k) => k.id === id && k.companyId === companyId);
          data.seoKeywords = data.seoKeywords.filter(
            (k) => !(k.id === id && k.companyId === companyId)
          );
          if (existing?.pageId) {
            const linkedPage = data.pages.find(
              (p) => p.id === existing.pageId && p.companyId === companyId
            );
            if (linkedPage) {
              if (existing.isPrimary) linkedPage.focusKeyword = '';
              syncPageKeywordsFromArray(data, linkedPage, nowIso);
            }
          }
        });
        await deleteSeoKeywordFromNeon(id);
        return NextResponse.json({ ok: true });
      }
    }

    if (entity === 'service') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const name = String(payload.name || 'New AC Service').trim();
          const slug = normalizeSlug(String(payload.slug || name));
          const item = {
            id: crypto.randomUUID(),
            companyId,
            name,
            slug,
            shortDescription: String(payload.shortDescription || ''),
            fullDescription: String(payload.fullDescription || payload.shortDescription || ''),
            startingPriceInr: payload.startingPriceInr ? Number(payload.startingPriceInr) : null,
            estimatedDuration: String(payload.estimatedDuration || '60 mins'),
            warrantyText: String(payload.warrantyText || '30-day warranty'),
            category: (payload.category === 'commercial' ? 'commercial' : 'residential') as
              | 'residential'
              | 'commercial',
            imageUrl: '/images/service-deep-cleaning.jpg',
            checklist: ['System pressure & safety inspection', 'Post-service performance verification'],
            isPublished: true,
            sortOrder: data.services.length + 1,
          };
          data.services.push(item);

          if (payload.autoGeneratePage && payload.locationId) {
            const company = data.companies.find((c) => c.id === companyId);
            const loc = data.locations.find((l) => l.id === payload.locationId);
            if (company && loc) {
              const pageSlug = generateFlatSeoSlug({ serviceSlug: slug, citySlug: loc.slug });
              if (!data.pages.some((p) => p.companyId === companyId && p.slug === pageSlug)) {
                const h1 = `${item.name} Service Center in ${loc.city}`;
                const rich = buildDynamicPageContent({ company, service: item, location: loc, h1 });
                data.pages.unshift({
                  id: crypto.randomUUID(),
                  companyId,
                  slug: pageSlug,
                  pageType: 'city_service',
                  title: `${h1} | ${company.name}`,
                  h1,
                  summary: rich.summary,
                  bodyMarkdown: rich.bodyMarkdown,
                  brandId: null,
                  serviceId: item.id,
                  locationId: loc.id,
                  localityId: null,
                  aeoAnswers: rich.aeoAnswers,
                  status: 'published',
                  noindex: false,
                  revisionNumber: 1,
                  seoTitle: rich.seoTitle,
                  metaDescription: rich.metaDescription,
                  focusKeyword: `${item.name} in ${loc.city}`,
                  secondaryKeywords: [`${item.name} near me`],
                  relatedKeywords: [],
                  searchIntent: inferSearchIntent({ serviceSlug: slug }),
                  canonicalUrl: `/${pageSlug}/`,
                  ogTitle: rich.seoTitle,
                  ogDescription: rich.metaDescription,
                  ogImage: item.imageUrl,
                  robotsDirective: 'index, follow',
                  schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              }
            }
          }
          return item;
        }
        if (action === 'update') {
          const item = data.services.find((s) => s.id === payload.id && s.companyId === companyId);
          if (item) {
            if (payload.name) item.name = String(payload.name);
            if (payload.shortDescription) item.shortDescription = String(payload.shortDescription);
            if (payload.fullDescription) item.fullDescription = String(payload.fullDescription);
            if (payload.startingPriceInr !== undefined) {
              item.startingPriceInr = payload.startingPriceInr ? Number(payload.startingPriceInr) : null;
            }
            if (typeof payload.isPublished === 'boolean') item.isPublished = payload.isPublished;
          }
          return item;
        }
        if (action === 'delete') {
          data.services = data.services.filter((s) => !(s.id === payload.id && s.companyId === companyId));
          return { deleted: true };
        }
        return null;
      });
      revalidatePath('/');
      revalidatePath('/services/');
      revalidatePath('/ac-repair-charges-lucknow/');
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'brand') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const name = String(payload.name || '').trim();
          const slug = normalizeSlug(String(payload.slug || name));
          const item = {
            id: crypto.randomUUID(),
            companyId,
            name,
            slug,
            logoUrl: '',
            description: String(
              payload.description ||
                `Independent multi-brand repair, servicing, and installation for ${name} air conditioners.`
            ),
            supportedAcTypes: ['Split AC', 'Inverter AC', 'Window AC'],
            commonProblems: [`${name} cooling drop`, `${name} PCB fault`],
            officialAuthorized: Boolean(payload.officialAuthorized),
            isPublished: true,
          };
          data.brands.push(item);

          if (payload.autoGeneratePage && payload.locationId) {
            const company = data.companies.find((c) => c.id === companyId);
            const loc = data.locations.find((l) => l.id === payload.locationId);
            const repairSvc = data.services.find(
              (s) => s.companyId === companyId && s.slug === 'ac-repair'
            );
            if (company && loc) {
              const pageSlug = generateFlatSeoSlug({
                brandSlug: slug,
                serviceSlug: 'ac-repair',
                citySlug: loc.slug,
              });
              if (!data.pages.some((p) => p.companyId === companyId && p.slug === pageSlug)) {
                const h1 = `${item.name} AC Repair Service Center in ${loc.city}`;
                const rich = buildDynamicPageContent({
                  company,
                  service: repairSvc,
                  brand: item,
                  location: loc,
                  h1,
                });
                data.pages.unshift({
                  id: crypto.randomUUID(),
                  companyId,
                  slug: pageSlug,
                  pageType: 'brand_service_city',
                  title: `${h1} | ${company.name}`,
                  h1,
                  summary: rich.summary,
                  bodyMarkdown: rich.bodyMarkdown,
                  brandId: item.id,
                  serviceId: repairSvc?.id || null,
                  locationId: loc.id,
                  localityId: null,
                  aeoAnswers: rich.aeoAnswers,
                  status: 'published',
                  noindex: false,
                  revisionNumber: 1,
                  seoTitle: rich.seoTitle,
                  metaDescription: rich.metaDescription,
                  focusKeyword: `${item.name} AC repair in ${loc.city}`,
                  secondaryKeywords: [`${item.name} AC service ${loc.city}`],
                  relatedKeywords: [],
                  searchIntent: 'brand_service',
                  canonicalUrl: `/${pageSlug}/`,
                  ogTitle: rich.seoTitle,
                  ogDescription: rich.metaDescription,
                  ogImage: '/images/hero-ac-technician.jpg',
                  robotsDirective: 'index, follow',
                  schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              }
            }
          }
          return item;
        }
        if (action === 'update') {
          const item = data.brands.find((b) => b.id === payload.id && b.companyId === companyId);
          if (item) {
            if (payload.name) item.name = String(payload.name);
            if (typeof payload.isPublished === 'boolean') item.isPublished = payload.isPublished;
            if (typeof payload.officialAuthorized === 'boolean') {
              item.officialAuthorized = payload.officialAuthorized;
            }
            if (payload.description) item.description = String(payload.description);
          }
          return item;
        }
        if (action === 'delete') {
          data.brands = data.brands.filter((b) => !(b.id === payload.id && b.companyId === companyId));
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'location') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const city = String(payload.city || payload.name || '').trim();
          const slug = normalizeSlug(city);
          const item = {
            id: crypto.randomUUID(),
            companyId,
            name: city,
            slug,
            city,
            state: String(payload.state || 'India'),
            country: 'India',
            pinCode: String(payload.pinCode || '110001'),
            latitude: Number(payload.latitude) || 26.8467,
            longitude: Number(payload.longitude) || 80.9462,
            localAddress: String(payload.localAddress || ''),
            description: String(payload.description || `AC repair & installation coverage in ${city}.`),
            serviceCoverage: String(payload.serviceCoverage || city),
            isServiceAvailable: true,
            isPublished: true,
          };
          data.locations.push(item);

          if (payload.autoGeneratePage) {
            const company = data.companies.find((c) => c.id === companyId);
            const repairSvc = data.services.find(
              (s) => s.companyId === companyId && s.slug === 'ac-repair'
            );
            if (company) {
              const pageSlug = generateFlatSeoSlug({ serviceSlug: 'ac-repair', citySlug: slug });
              if (!data.pages.some((p) => p.companyId === companyId && p.slug === pageSlug)) {
                const h1 = `AC Repair Service Center in ${city}`;
                const rich = buildDynamicPageContent({
                  company,
                  service: repairSvc,
                  location: item,
                  h1,
                });
                data.pages.unshift({
                  id: crypto.randomUUID(),
                  companyId,
                  slug: pageSlug,
                  pageType: 'city_service',
                  title: `${h1} | ${company.name}`,
                  h1,
                  summary: rich.summary,
                  bodyMarkdown: rich.bodyMarkdown,
                  brandId: null,
                  serviceId: repairSvc?.id || null,
                  locationId: item.id,
                  localityId: null,
                  aeoAnswers: rich.aeoAnswers,
                  status: 'published',
                  noindex: false,
                  revisionNumber: 1,
                  seoTitle: rich.seoTitle,
                  metaDescription: rich.metaDescription,
                  focusKeyword: `AC repair in ${city}`,
                  secondaryKeywords: [`AC service near me`, `AC repair ${city}`],
                  relatedKeywords: [],
                  searchIntent: 'local_repair',
                  canonicalUrl: `/${pageSlug}/`,
                  ogTitle: rich.seoTitle,
                  ogDescription: rich.metaDescription,
                  ogImage: '/images/hero-ac-technician.jpg',
                  robotsDirective: 'index, follow',
                  schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
              }
            }
          }
          return item;
        }
        if (action === 'update') {
          const item = data.locations.find((l) => l.id === payload.id && l.companyId === companyId);
          if (item) {
            if (typeof payload.isServiceAvailable === 'boolean') {
              item.isServiceAvailable = payload.isServiceAvailable;
            }
            if (typeof payload.isPublished === 'boolean') {
              item.isPublished = payload.isPublished;
            }
            if (payload.pinCode) item.pinCode = String(payload.pinCode);
            if (payload.serviceCoverage) item.serviceCoverage = String(payload.serviceCoverage);
            if (payload.description) item.description = String(payload.description);
          }
          return item;
        }
        if (action === 'delete') {
          data.locations = data.locations.filter(
            (l) => !(l.id === payload.id && l.companyId === companyId)
          );
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'locality') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const name = String(payload.name || '').trim();
          const locationId = String(payload.locationId || '');
          const loc = data.locations.find((l) => l.id === locationId && l.companyId === companyId);
          if (!name || !loc) {
            throw new Error('Locality name and valid parent city are required.');
          }
          const slug = normalizeSlug(String(payload.slug || name));
          const item = {
            id: crypto.randomUUID(),
            companyId,
            locationId: loc.id,
            name,
            slug,
            pinCode: String(payload.pinCode || loc.pinCode || '226010'),
            description: String(
              payload.description ||
                `Same-day technician dispatch for AC repair, deep servicing, and split AC installation in ${name}, ${loc.city}.`
            ),
            isPublished: payload.isPublished !== false,
          };
          data.localities.push(item);

          if (payload.autoGeneratePage) {
            const company = data.companies.find((c) => c.id === companyId);
            const repairSvc = data.services.find(
              (s) => s.companyId === companyId && s.slug === 'ac-repair'
            );
            if (company) {
              const pageSlug = generateFlatSeoSlug({
                serviceSlug: 'ac-repair',
                citySlug: loc.slug,
                localitySlug: slug,
              });
              if (!data.pages.some((p) => p.companyId === companyId && p.slug === pageSlug)) {
                const h1 = `AC Repair Service Center in ${name}, ${loc.city}`;
                const rich = buildDynamicPageContent({
                  company,
                  service: repairSvc,
                  location: loc,
                  locality: item,
                  h1,
                });
                const pageId = crypto.randomUUID();
                const primaryKw = `AC repair in ${name} ${loc.city}`;
                data.pages.unshift({
                  id: pageId,
                  companyId,
                  slug: pageSlug,
                  pageType: 'locality_service',
                  title: `${h1} | ${company.name}`,
                  h1,
                  summary: rich.summary,
                  bodyMarkdown: rich.bodyMarkdown,
                  brandId: null,
                  serviceId: repairSvc?.id || null,
                  locationId: loc.id,
                  localityId: item.id,
                  aeoAnswers: rich.aeoAnswers,
                  status: 'published',
                  noindex: false,
                  revisionNumber: 1,
                  seoTitle: rich.seoTitle,
                  metaDescription: rich.metaDescription,
                  focusKeyword: primaryKw,
                  secondaryKeywords: [`AC service ${name} ${loc.city}`],
                  relatedKeywords: [],
                  searchIntent: 'local_repair',
                  canonicalUrl: `/${pageSlug}/`,
                  ogTitle: rich.seoTitle,
                  ogDescription: rich.metaDescription,
                  ogImage: '/images/hero-ac-technician.jpg',
                  robotsDirective: 'index, follow',
                  schemaTypes: ['Organization', 'HVACBusiness', 'Service', 'BreadcrumbList', 'FAQPage'],
                  createdAt: nowIso,
                  updatedAt: nowIso,
                });
                const pk: SeoKeywordRecord = {
                  id: crypto.randomUUID(),
                  companyId,
                  keyword: primaryKw,
                  keywordType: 'primary',
                  isPrimary: true,
                  searchIntent: 'local_repair',
                  serviceId: repairSvc?.id || null,
                  locationId: loc.id,
                  localityId: item.id,
                  brandId: null,
                  pageId,
                  notes: 'Auto-created with locality',
                  createdAt: nowIso,
                  updatedAt: nowIso,
                };
                data.seoKeywords.unshift(pk);
              }
            }
          }
          return item;
        }
        if (action === 'update') {
          const item = data.localities.find((a) => a.id === payload.id && a.companyId === companyId);
          if (item) {
            if (payload.name) item.name = String(payload.name);
            if (payload.pinCode) item.pinCode = String(payload.pinCode);
            if (payload.description) item.description = String(payload.description);
            if (typeof payload.isPublished === 'boolean') item.isPublished = payload.isPublished;
          }
          return item;
        }
        if (action === 'delete') {
          data.localities = data.localities.filter(
            (a) => !(a.id === payload.id && a.companyId === companyId)
          );
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'redirect') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const fromSlug = normalizeSlug(String(payload.fromSlug || ''));
          const toSlug = normalizeSlug(String(payload.toSlug || ''));
          if (!fromSlug || !toSlug || fromSlug === toSlug) {
            throw new Error('Source and target slugs must be valid and distinct.');
          }
          const redir = {
            id: crypto.randomUUID(),
            companyId,
            fromSlug,
            toSlug,
            statusCode: (Number(payload.statusCode) === 302 ? 302 : 301) as 301 | 302,
            createdAt: nowIso,
          };
          data.redirects.unshift(redir);
          return redir;
        }
        if (action === 'delete') {
          data.redirects = data.redirects.filter(
            (r) => !(r.id === payload.id && r.companyId === companyId)
          );
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'blog_post') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const title = String(payload.title || 'New HVAC Guide');
          const slug = normalizeSlug(String(payload.slug || title));
          const item = {
            id: crypto.randomUUID(),
            companyId,
            slug,
            title,
            excerpt: String(payload.excerpt || ''),
            contentMarkdown: String(payload.contentMarkdown || ''),
            authorName: String(payload.authorName || session.name),
            reviewerName: String(payload.reviewerName || 'Technical Review Desk'),
            category: String(payload.category || 'Maintenance Guides'),
            tags: ['AC Maintenance'],
            featuredImage: '/images/service-deep-cleaning.jpg',
            readingMinutes: Number(payload.readingMinutes) || 5,
            seoTitle: `${title}`,
            metaDescription: String(payload.excerpt || title),
            status: (payload.status as 'draft' | 'published') || 'published',
            publishedAt: nowIso,
            updatedAt: nowIso,
          };
          data.blogPosts.unshift(item);
          return item;
        }
        if (action === 'update') {
          const item = data.blogPosts.find((b) => b.id === payload.id && b.companyId === companyId);
          if (item && payload.status) {
            item.status = payload.status as 'draft' | 'published' | 'unpublished';
            item.updatedAt = nowIso;
          }
          return item;
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'faq') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const item = {
            id: crypto.randomUUID(),
            companyId,
            category: String(payload.category || 'General'),
            question: String(payload.question || ''),
            answer: String(payload.answer || ''),
            brandId: null,
            serviceId: null,
            isPublished: true,
            sortOrder: data.faqs.length + 1,
          };
          data.faqs.push(item);
          return item;
        }
        if (action === 'delete') {
          data.faqs = data.faqs.filter((f) => !(f.id === payload.id && f.companyId === companyId));
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'user') {
      if (session.role !== 'super_admin') {
        return NextResponse.json({ error: 'Only Super Admin manages users' }, { status: 403 });
      }
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const email = String(payload.email || '').trim().toLowerCase();
          const password = String(payload.password || '');
          if (!email || password.length < 8) {
            throw new Error('Valid email and 8+ character password required');
          }
          const newUser = {
            id: crypto.randomUUID(),
            email,
            name: String(payload.name || 'Staff Member'),
            passwordHash: hashPassword(password),
            role:
              (payload.role as
                | 'company_admin'
                | 'manager'
                | 'seo_editor'
                | 'technician'
                | 'viewer') || 'manager',
            companyIds: Array.isArray(payload.companyIds)
              ? (payload.companyIds as string[])
              : [companyId],
            isActive: true,
            lastLoginAt: null,
            createdAt: nowIso,
          };
          data.users.push(newUser);
          return {
            id: newUser.id,
            email: newUser.email,
            name: newUser.name,
            role: newUser.role,
            companyIds: newUser.companyIds,
            isActive: newUser.isActive,
          };
        }
        if (action === 'delete') {
          data.users = data.users.filter((u) => u.id !== payload.id);
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'report_schedule') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const sched = {
            id: crypto.randomUUID(),
            companyId,
            reportType: String(payload.reportType || 'Weekly Leads Summary'),
            frequency: (payload.frequency as 'daily' | 'weekly' | 'monthly') || 'weekly',
            recipientEmail: String(payload.recipientEmail || ''),
            format: (payload.format as 'csv' | 'xlsx' | 'pdf') || 'pdf',
            isActive: true,
            createdAt: nowIso,
          };
          data.reportSchedules.unshift(sched);
          return sched;
        }
        if (action === 'delete') {
          data.reportSchedules = data.reportSchedules.filter(
            (r) => !(r.id === payload.id && r.companyId === companyId)
          );
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (entity === 'service_job') {
      const updated = await mutateStore((data) => {
        if (action === 'create') {
          const count = data.serviceJobs.filter((j) => j.companyId === companyId).length + 1;
          const item: ServiceJobRecord = {
            id: crypto.randomUUID(),
            companyId,
            jobCode: `JOB-${String(count).padStart(4, '0')}`,
            customerName: String(payload.customerName || '').trim(),
            customerPhone: String(payload.customerPhone || '').trim(),
            customerEmail: String(payload.customerEmail || '').trim(),
            customerAddress: String(payload.customerAddress || '').trim(),
            acBrand: String(payload.acBrand || '').trim(),
            acModel: String(payload.acModel || '').trim(),
            issueDescription: String(payload.issueDescription || '').trim(),
            servicePerformed: String(payload.servicePerformed || '').trim(),
            technicianName: String(payload.technicianName || 'Unassigned').trim(),
            chargeAmountInr: Number(payload.chargeAmountInr || 0),
            paymentStatus: (payload.paymentStatus as ServiceJobPaymentStatus) || 'unpaid',
            jobDate: String(payload.jobDate || nowIso.slice(0, 10)),
            status: (payload.status as ServiceJobStatus) || 'Pending',
            notes: String(payload.notes || '').trim(),
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          data.serviceJobs.unshift(item);
          return item;
        }
        if (action === 'update') {
          const item = data.serviceJobs.find((j) => j.id === payload.id && j.companyId === companyId);
          if (item) {
            if (payload.customerName !== undefined) item.customerName = String(payload.customerName);
            if (payload.customerPhone !== undefined) item.customerPhone = String(payload.customerPhone);
            if (payload.customerEmail !== undefined) item.customerEmail = String(payload.customerEmail);
            if (payload.customerAddress !== undefined) item.customerAddress = String(payload.customerAddress);
            if (payload.acBrand !== undefined) item.acBrand = String(payload.acBrand);
            if (payload.acModel !== undefined) item.acModel = String(payload.acModel);
            if (payload.issueDescription !== undefined) item.issueDescription = String(payload.issueDescription);
            if (payload.servicePerformed !== undefined) item.servicePerformed = String(payload.servicePerformed);
            if (payload.technicianName !== undefined) item.technicianName = String(payload.technicianName);
            if (payload.chargeAmountInr !== undefined) item.chargeAmountInr = Number(payload.chargeAmountInr);
            if (payload.paymentStatus !== undefined) item.paymentStatus = payload.paymentStatus as ServiceJobPaymentStatus;
            if (payload.jobDate !== undefined) item.jobDate = String(payload.jobDate);
            if (payload.status !== undefined) item.status = payload.status as ServiceJobStatus;
            if (payload.notes !== undefined) item.notes = String(payload.notes);
            item.updatedAt = nowIso;
          }
          return item;
        }
        if (action === 'delete') {
          data.serviceJobs = data.serviceJobs.filter(
            (j) => !(j.id === payload.id && j.companyId === companyId)
          );
          return { deleted: true };
        }
        return null;
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    return NextResponse.json({ error: 'Unsupported CMS entity' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'CMS operation failed' },
      { status: 400 }
    );
  }
}
