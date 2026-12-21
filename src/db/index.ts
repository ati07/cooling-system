/**
 * Primary data layer — all reads and writes go through Neon PostgreSQL.
 * readStore()   → queries DB, returns PlatformDataset (30s cache)
 * mutateStore() → loads from DB, applies mutator, diffs, persists changes
 */

import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq, inArray, desc } from 'drizzle-orm';
import * as schema from './schema';
import type {
  PlatformDataset,
  CompanyRecord,
  AcTypeRecord,
  ServiceRecord,
  BrandRecord,
  LocationRecord,
  LocalityRecord,
  SeoPageRecord,
  SeoKeywordRecord,
  SearchConsoleMetricRecord,
  RedirectRecord,
  FaqRecord,
  TestimonialRecord,
  BlogPostRecord,
  LeadRecord,
  LeadNoteRecord,
  EmailNotificationRecord,
  NotificationTemplateRecord,
  UserRecord,
  AuditLogRecord,
  ReportScheduleRecord,
  ServiceJobRecord,
  ServiceJobStatus,
  ServiceJobPaymentStatus,
  PageStatus,
  SearchIntent,
  LeadSource,
  LeadStatus,
  RoleName,
} from '@/lib/types';

// ── Helpers ──────────────────────────────────────────────────────────────────

function ts(d: Date | null | undefined): string {
  return d ? d.toISOString() : new Date().toISOString();
}
function str(v: string | null | undefined): string {
  return v ?? '';
}
function arr<T>(v: T[] | null | undefined): T[] {
  return Array.isArray(v) ? v : [];
}

export function getNeonDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured');
  return drizzle(neon(url), { schema });
}

export function isNeonConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

// ── Module-level cache (invalidated on every mutateStore) ─────────────────────

interface StoreCache {
  data: PlatformDataset;
  ts: number;
}
declare global {
  var _climaStoreCache: StoreCache | undefined;
}
const CACHE_TTL = process.env.NODE_ENV === 'development' ? 0 : 30_000;

function invalidateCache() {
  globalThis._climaStoreCache = undefined;
}

// ── DB → PlatformDataset loader ──────────────────────────────────────────────

async function loadFromDb(): Promise<PlatformDataset> {
  const db = getNeonDb();

  const [
    companyRows,
    domainRows,
    acTypeRows,
    serviceRows,
    brandRows,
    locationRows,
    localityRows,
    pageRows,
    pageSeoRows,
    seoKwRows,
    redirectRows,
    faqRows,
    testimonialRows,
    blogRows,
    templateRows,
    scheduleRows,
    auditRows,
    leadRows,
    leadNoteRows,
    userRows,
    userRoleRows,
    roleRows,
    gscRows,
    serviceJobRows,
    activityEventRows,
  ] = await Promise.all([
    db.select().from(schema.companies),
    db.select().from(schema.companyDomains),
    db.select().from(schema.acTypes),
    db.select().from(schema.services),
    db.select().from(schema.acBrands),
    db.select().from(schema.locations),
    db.select().from(schema.localities),
    db.select().from(schema.pages),
    db.select().from(schema.pageSeo),
    db.select().from(schema.seoKeywords),
    db.select().from(schema.redirects),
    db.select().from(schema.faqs),
    db.select().from(schema.testimonials),
    db.select().from(schema.blogPosts),
    db.select().from(schema.notificationTemplates),
    db.select().from(schema.reportSchedules),
    db.select().from(schema.auditLogs),
    db.select().from(schema.leads),
    db.select().from(schema.leadNotes),
    db.select().from(schema.users),
    db.select().from(schema.userCompanyRoles),
    db.select().from(schema.roles),
    db.select().from(schema.searchConsoleMetrics),
    db.select().from(schema.serviceJobs),
    db.select().from(schema.activityEvents)
      .orderBy(desc(schema.activityEvents.occurredAt))
      .limit(500),
  ]);

  // Index helpers
  const domainsByCompany = new Map<string, string[]>();
  for (const d of domainRows) {
    const list = domainsByCompany.get(d.companyId) ?? [];
    list.push(d.domain);
    domainsByCompany.set(d.companyId, list);
  }

  const seoByPageId = new Map<string, (typeof pageSeoRows)[number]>();
  for (const s of pageSeoRows) seoByPageId.set(s.pageId, s);

  const notesByLead = new Map<string, LeadNoteRecord[]>();
  for (const n of leadNoteRows) {
    const list = notesByLead.get(n.leadId) ?? [];
    list.push({
      id: n.id,
      leadId: n.leadId,
      authorName: n.authorName,
      note: n.note,
      createdAt: ts(n.createdAt),
    });
    notesByLead.set(n.leadId, list);
  }

  const roleById = new Map<string, string>();
  for (const r of roleRows) roleById.set(r.id, r.name);

  const companyIdsByUser = new Map<string, string[]>();
  for (const ucr of userRoleRows) {
    const list = companyIdsByUser.get(ucr.userId) ?? [];
    list.push(ucr.companyId);
    companyIdsByUser.set(ucr.userId, list);
  }

  // ── Map each table to its Record type ──────────────────────────────────────

  const companies: CompanyRecord[] = companyRows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    tagline: str(c.tagline),
    logoUrl: str(c.logoUrl),
    faviconUrl: str(c.faviconUrl),
    description: str(c.description),
    primaryPhone: c.primaryPhone,
    secondaryPhone: str(c.secondaryPhone),
    whatsappNumber: c.whatsappNumber,
    whatsappDefaultMessage: c.whatsappDefaultMessage,
    email: c.email,
    address: c.address,
    city: c.city,
    state: c.state,
    pinCode: c.pinCode,
    country: c.country,
    googleMapsUrl: str(c.googleMapsUrl),
    latitude: c.latitude ?? 0,
    longitude: c.longitude ?? 0,
    operatingHours: c.operatingHours,
    emergencyAvailable: c.emergencyAvailable,
    gstNumber: str(c.gstNumber),
    registrationNumber: str(c.registrationNumber),
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor,
    domains: domainsByCompany.get(c.id) ?? [],
    isActive: c.isActive,
    isDefault: c.isDefault,
    createdAt: ts(c.createdAt),
    updatedAt: ts(c.updatedAt),
  }));

  const acTypes: AcTypeRecord[] = acTypeRows.map((t) => ({
    id: t.id,
    companyId: t.companyId,
    name: t.name,
    slug: t.slug,
    category: t.category as 'residential' | 'commercial',
    description: t.description,
    isActive: t.isActive,
  }));

  const services: ServiceRecord[] = serviceRows.map((s) => ({
    id: s.id,
    companyId: s.companyId,
    name: s.name,
    slug: s.slug,
    shortDescription: s.shortDescription,
    fullDescription: s.fullDescription,
    startingPriceInr: s.startingPriceInr,
    estimatedDuration: str(s.estimatedDuration),
    warrantyText: str(s.warrantyText),
    category: s.category as 'residential' | 'commercial',
    imageUrl: str(s.imageUrl),
    checklist: arr(s.checklist as string[]),
    isPublished: s.isPublished,
    sortOrder: s.sortOrder,
  }));

  const brands: BrandRecord[] = brandRows.map((b) => ({
    id: b.id,
    companyId: b.companyId,
    name: b.name,
    slug: b.slug,
    logoUrl: str(b.logoUrl),
    description: b.description,
    supportedAcTypes: arr(b.supportedAcTypes as string[]),
    commonProblems: arr(b.commonProblems as string[]),
    officialAuthorized: b.officialAuthorized,
    isPublished: b.isPublished,
  }));

  const locations: LocationRecord[] = locationRows.map((l) => ({
    id: l.id,
    companyId: l.companyId,
    name: l.name,
    slug: l.slug,
    city: l.city,
    state: l.state,
    country: l.country,
    pinCode: str(l.pinCode),
    latitude: l.latitude,
    longitude: l.longitude,
    localAddress: str(l.localAddress),
    description: l.description,
    serviceCoverage: str(l.serviceCoverage),
    isServiceAvailable: l.isServiceAvailable,
    isPublished: l.isPublished,
  }));

  const localities: LocalityRecord[] = localityRows.map((a) => ({
    id: a.id,
    companyId: a.companyId,
    locationId: a.locationId,
    name: a.name,
    slug: a.slug,
    pinCode: a.pinCode,
    description: str(a.description),
    isPublished: a.isPublished,
  }));

  const pages: SeoPageRecord[] = pageRows.map((p) => {
    const seo = seoByPageId.get(p.id);
    return {
      id: p.id,
      companyId: p.companyId,
      slug: p.slug,
      pageType: p.pageType as SeoPageRecord['pageType'],
      title: p.title,
      h1: p.h1,
      summary: p.summary,
      bodyMarkdown: p.bodyMarkdown,
      brandId: p.brandId,
      serviceId: p.serviceId,
      locationId: p.locationId,
      localityId: p.localityId,
      aeoAnswers: arr(p.aeoAnswers as { question: string; answer: string }[]),
      status: p.status as PageStatus,
      noindex: p.noindex,
      revisionNumber: p.revisionNumber,
      seoTitle: str(seo?.seoTitle),
      metaDescription: str(seo?.metaDescription),
      focusKeyword: str(seo?.focusKeyword),
      secondaryKeywords: arr(seo?.secondaryKeywords as string[]),
      relatedKeywords: arr(seo?.relatedKeywords as string[]),
      searchIntent: (seo?.searchIntent ?? 'local_service') as SearchIntent,
      canonicalUrl: str(seo?.canonicalUrl),
      ogTitle: str(seo?.ogTitle),
      ogDescription: str(seo?.ogDescription),
      ogImage: str(seo?.ogImage),
      robotsDirective: str(seo?.robotsDirective),
      schemaTypes: arr(seo?.schemaTypes as string[]),
      createdAt: ts(p.createdAt),
      updatedAt: ts(p.updatedAt),
    };
  });

  const seoKeywords: SeoKeywordRecord[] = seoKwRows.map((k) => ({
    id: k.id,
    companyId: k.companyId,
    keyword: k.keyword,
    keywordType: k.keywordType as 'primary' | 'secondary' | 'related',
    isPrimary: k.isPrimary,
    searchIntent: k.searchIntent as SearchIntent,
    serviceId: k.serviceId,
    locationId: k.locationId,
    localityId: k.localityId,
    brandId: k.brandId,
    pageId: k.pageId,
    notes: str(k.notes),
    createdAt: ts(k.createdAt),
    updatedAt: ts(k.updatedAt),
  }));

  const redirects: RedirectRecord[] = redirectRows.map((r) => ({
    id: r.id,
    companyId: r.companyId,
    fromSlug: r.fromSlug,
    toSlug: r.toSlug,
    statusCode: r.statusCode as 301 | 302,
    createdAt: ts(r.createdAt),
  }));

  const faqs: FaqRecord[] = faqRows.map((f) => ({
    id: f.id,
    companyId: f.companyId,
    category: f.category,
    question: f.question,
    answer: f.answer,
    brandId: f.brandId,
    serviceId: f.serviceId,
    isPublished: f.isPublished,
    sortOrder: f.sortOrder,
  }));

  const testimonials: TestimonialRecord[] = testimonialRows.map((t) => ({
    id: t.id,
    companyId: t.companyId,
    customerName: t.customerName,
    customerRole: str(t.customerRole),
    city: t.city,
    serviceName: t.serviceName,
    rating: t.rating,
    quote: t.quote,
    isVerified: t.isVerified,
    isPublished: t.isPublished,
    createdAt: ts(t.createdAt),
  }));

  const blogPosts: BlogPostRecord[] = blogRows.map((b) => ({
    id: b.id,
    companyId: b.companyId,
    slug: b.slug,
    title: b.title,
    excerpt: b.excerpt,
    contentMarkdown: b.contentMarkdown,
    authorName: b.authorName,
    reviewerName: b.reviewerName,
    category: b.category,
    tags: arr(b.tags as string[]),
    featuredImage: str(b.featuredImage),
    readingMinutes: b.readingMinutes,
    seoTitle: b.seoTitle,
    metaDescription: b.metaDescription,
    status: b.status as PageStatus,
    publishedAt: ts(b.publishedAt),
    updatedAt: ts(b.updatedAt),
  }));

  const leads: LeadRecord[] = leadRows.map((l) => ({
    id: l.id,
    leadCode: l.leadCode,
    companyId: l.companyId,
    customerName: l.customerName,
    phone: l.phone,
    whatsapp: str(l.whatsapp),
    email: str(l.email),
    city: l.city,
    locality: str(l.locality),
    pinCode: str(l.pinCode),
    acBrand: str(l.acBrand),
    acType: str(l.acType),
    requestedService: l.requestedService,
    problemDescription: str(l.problemDescription),
    preferredDate: str(l.preferredDate),
    preferredTime: str(l.preferredTime),
    source: (l.source ?? 'booking_form') as LeadSource,
    landingPage: str(l.landingPage),
    assignedStaff: str(l.assignedStaff),
    status: l.status as LeadStatus,
    notes: notesByLead.get(l.id) ?? [],
    followUpDate: '',
    createdAt: ts(l.createdAt),
    updatedAt: ts(l.updatedAt),
  }));

  const users: UserRecord[] = userRows.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    passwordHash: u.passwordHash,
    role: (u.isSuperAdmin ? 'super_admin' : ((u.roleId ? roleById.get(u.roleId) : null) ?? 'viewer')) as RoleName,
    companyIds: companyIdsByUser.get(u.id) ?? [],
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt ? ts(u.lastLoginAt) : null,
    createdAt: ts(u.createdAt),
  }));

  const notificationTemplates: NotificationTemplateRecord[] = templateRows.map((t) => ({
    id: t.id,
    companyId: t.companyId,
    eventKey: t.eventKey,
    subject: t.subject,
    bodyTemplate: t.bodyTemplate,
    isActive: t.isActive,
  }));

  const reportSchedules: ReportScheduleRecord[] = scheduleRows.map((r) => ({
    id: r.id,
    companyId: r.companyId,
    reportType: r.reportType,
    frequency: r.frequency as 'daily' | 'weekly' | 'monthly',
    recipientEmail: r.recipientEmail,
    format: r.format as 'csv' | 'xlsx' | 'pdf',
    isActive: r.isActive,
    createdAt: ts(r.createdAt),
  }));

  const auditLogs: AuditLogRecord[] = auditRows.map((a) => ({
    id: a.id,
    companyId: a.companyId,
    actorEmail: a.actorEmail,
    action: a.action,
    entityType: a.entityType,
    entityId: str(a.entityId),
    details: (a.details as Record<string, unknown>) ?? {},
    createdAt: ts(a.createdAt),
  }));

  const searchConsoleMetrics: SearchConsoleMetricRecord[] = gscRows.map((g) => ({
    id: g.id,
    companyId: g.companyId,
    date: g.date,
    pagePath: g.pagePath,
    query: g.query,
    clicks: g.clicks,
    impressions: g.impressions,
    ctr: g.ctr,
    position: g.position,
    source: (g.source ?? 'csv_import') as 'gsc_api' | 'csv_import',
    syncedAt: ts(g.syncedAt),
  }));

  const serviceJobs: ServiceJobRecord[] = serviceJobRows.map((j) => ({
    id: j.id,
    companyId: j.companyId,
    jobCode: j.jobCode,
    customerName: j.customerName,
    customerPhone: j.customerPhone,
    customerEmail: str(j.customerEmail),
    customerAddress: j.customerAddress,
    acBrand: str(j.acBrand),
    acModel: str(j.acModel),
    issueDescription: j.issueDescription,
    servicePerformed: str(j.servicePerformed),
    technicianName: str(j.technicianName),
    chargeAmountInr: j.chargeAmountInr,
    paymentStatus: (j.paymentStatus ?? 'unpaid') as ServiceJobPaymentStatus,
    jobDate: j.jobDate,
    status: j.status as ServiceJobStatus,
    notes: str(j.notes),
    createdAt: ts(j.createdAt),
    updatedAt: ts(j.updatedAt),
  }));

  return {
    companies,
    acTypes,
    services,
    brands,
    locations,
    localities,
    pages,
    seoKeywords,
    searchConsoleMetrics,
    redirects,
    faqs,
    testimonials,
    blogPosts,
    sessions: [],
    events: activityEventRows.map((e) => ({
      id: e.id,
      companyId: e.companyId,
      visitorId: e.visitorId ?? 'anon',
      sessionId: e.sessionId ?? '',
      leadId: e.leadId ?? null,
      eventName: e.eventName as import('@/lib/types').ActivityEventName,
      pageUrl: e.pageUrl,
      pageTitle: e.pageTitle ?? '',
      elementName: e.elementName ?? '',
      referrer: e.referrer ?? 'direct',
      trafficSource: e.trafficSource ?? 'Direct',
      device: e.device ?? 'Desktop',
      browser: e.browser ?? 'Chrome',
      os: e.os ?? 'Windows',
      city: e.city ?? 'Lucknow',
      state: e.state ?? 'Uttar Pradesh',
      country: e.country ?? 'India',
      latitude: e.latitude ?? 0,
      longitude: e.longitude ?? 0,
      occurredAt: e.occurredAt instanceof Date ? e.occurredAt.toISOString() : String(e.occurredAt),
    })),
    leads,
    emailNotifications: [],
    notificationTemplates,
    users,
    auditLogs,
    reportSchedules,
    serviceJobs,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function readStore(): Promise<PlatformDataset> {
  const cached = globalThis._climaStoreCache;
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;
  const data = await loadFromDb();
  globalThis._climaStoreCache = { data, ts: Date.now() };
  return data;
}

export async function mutateStore<T>(
  mutator: (data: PlatformDataset) => T | Promise<T>
): Promise<T> {
  const before = await readStore();
  // Deep clone so we can diff afterwards
  const after: PlatformDataset = JSON.parse(JSON.stringify(before));
  const result = await mutator(after);
  await persistMutations(before, after);
  invalidateCache();
  return result;
}

// ── Diff helpers ─────────────────────────────────────────────────────────────

function diffIds<T extends { id: string }>(
  before: T[],
  after: T[]
): { upserted: T[]; deletedIds: string[] } {
  const beforeMap = new Map(before.map((x) => [x.id, JSON.stringify(x)]));
  const afterMap = new Map(after.map((x) => [x.id, x]));
  const upserted: T[] = [];
  for (const [id, item] of afterMap) {
    if (!beforeMap.has(id) || beforeMap.get(id) !== JSON.stringify(item)) {
      upserted.push(item);
    }
  }
  const deletedIds: string[] = [];
  for (const id of beforeMap.keys()) {
    if (!afterMap.has(id)) deletedIds.push(id);
  }
  return { upserted, deletedIds };
}

// ── Persist mutations to DB ───────────────────────────────────────────────────

async function persistMutations(before: PlatformDataset, after: PlatformDataset) {
  const db = getNeonDb();
  const tasks: Promise<unknown>[] = [];

  // ── Leads ──────────────────────────────────────────────────────────────────
  const { upserted: leads, deletedIds: deletedLeadIds } = diffIds(before.leads, after.leads);
  for (const l of leads) {
    tasks.push(
      db
        .insert(schema.leads)
        .values({
          id: l.id,
          leadCode: l.leadCode,
          companyId: l.companyId,
          customerName: l.customerName,
          phone: l.phone,
          whatsapp: l.whatsapp,
          email: l.email,
          city: l.city,
          locality: l.locality,
          pinCode: l.pinCode,
          acBrand: l.acBrand,
          acType: l.acType,
          requestedService: l.requestedService,
          problemDescription: l.problemDescription,
          preferredDate: l.preferredDate,
          preferredTime: l.preferredTime,
          source: l.source,
          landingPage: l.landingPage,
          assignedStaff: l.assignedStaff,
          status: l.status,
        })
        .onConflictDoUpdate({
          target: schema.leads.id,
          set: {
            status: l.status,
            assignedStaff: l.assignedStaff,
            preferredDate: l.preferredDate,
            preferredTime: l.preferredTime,
            updatedAt: new Date(),
          },
        })
        .then(async () => {
          // Persist any new lead notes
          const beforeNotes = before.leads.find((x) => x.id === l.id)?.notes ?? [];
          const afterNotes = l.notes;
          const { upserted: newNotes } = diffIds(beforeNotes, afterNotes);
          for (const n of newNotes) {
            await db
              .insert(schema.leadNotes)
              .values({
                id: n.id,
                companyId: l.companyId,
                leadId: n.leadId,
                authorName: n.authorName,
                note: n.note,
              })
              .onConflictDoNothing();
          }
        })
    );
  }

  if (deletedLeadIds.length) {
    tasks.push(db.delete(schema.leads).where(inArray(schema.leads.id, deletedLeadIds)));
  }

  // ── Users ──────────────────────────────────────────────────────────────────
  const { upserted: users, deletedIds: deletedUserIds } = diffIds(before.users, after.users);
  if (users.length || deletedUserIds.length) {
    tasks.push(
      (async () => {
        const roleRows = await db.select().from(schema.roles);
        const roleIdByName = new Map(roleRows.map((r) => [r.name, r.id]));
        const inner: Promise<unknown>[] = [];
        for (const u of users) {
          const isSuperAdmin = u.role === 'super_admin';
          const roleId = roleIdByName.get(u.role) ?? null;
          inner.push(
            db
              .insert(schema.users)
              .values({
                id: u.id,
                email: u.email,
                name: u.name,
                passwordHash: u.passwordHash,
                roleId,
                isSuperAdmin,
                isActive: u.isActive,
                lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt) : null,
              })
              .onConflictDoUpdate({
                target: schema.users.id,
                set: {
                  name: u.name,
                  roleId,
                  isSuperAdmin,
                  isActive: u.isActive,
                  lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt) : null,
                  updatedAt: new Date(),
                },
              })
              .then(async () => {
                if (u.companyIds.length && roleId) {
                  for (const cid of u.companyIds) {
                    await db
                      .insert(schema.userCompanyRoles)
                      .values({ id: crypto.randomUUID(), userId: u.id, companyId: cid, roleId })
                      .onConflictDoNothing();
                  }
                }
              })
          );
        }
        if (deletedUserIds.length) {
          inner.push(db.delete(schema.users).where(inArray(schema.users.id, deletedUserIds)));
        }
        await Promise.all(inner);
      })()
    );
  }

  // ── Pages + page_seo ──────────────────────────────────────────────────────
  const { upserted: pages, deletedIds: deletedPageIds } = diffIds(before.pages, after.pages);
  for (const p of pages) {
    tasks.push(
      db
        .insert(schema.pages)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.pages.id,
          set: {
            title: p.title,
            h1: p.h1,
            summary: p.summary,
            bodyMarkdown: p.bodyMarkdown,
            status: p.status,
            noindex: p.noindex,
            revisionNumber: p.revisionNumber,
            updatedAt: new Date(),
          },
        })
        .then(() =>
          db
            .insert(schema.pageSeo)
            .values({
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
            })
            .onConflictDoUpdate({
              target: schema.pageSeo.pageId,
              set: {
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
                updatedAt: new Date(),
              },
            })
        )
    );
  }
  if (deletedPageIds.length) {
    tasks.push(
      db.delete(schema.pages).where(inArray(schema.pages.id, deletedPageIds))
    );
  }

  // ── SEO Keywords ───────────────────────────────────────────────────────────
  const { upserted: kws, deletedIds: deletedKwIds } = diffIds(
    before.seoKeywords,
    after.seoKeywords
  );
  for (const k of kws) {
    tasks.push(
      db
        .insert(schema.seoKeywords)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.seoKeywords.id,
          set: {
            keyword: k.keyword,
            keywordType: k.keywordType,
            isPrimary: k.isPrimary,
            searchIntent: k.searchIntent,
            notes: k.notes,
            updatedAt: new Date(),
          },
        })
    );
  }
  if (deletedKwIds.length) {
    tasks.push(
      db.delete(schema.seoKeywords).where(inArray(schema.seoKeywords.id, deletedKwIds))
    );
  }

  // ── Audit logs (append only) ──────────────────────────────────────────────
  const { upserted: newAudit } = diffIds(before.auditLogs, after.auditLogs);
  for (const a of newAudit) {
    tasks.push(
      db
        .insert(schema.auditLogs)
        .values({
          id: a.id,
          companyId: a.companyId,
          actorEmail: a.actorEmail,
          action: a.action,
          entityType: a.entityType,
          entityId: a.entityId,
          details: a.details,
        })
        .onConflictDoNothing()
    );
  }

  // ── GSC metrics (append only) ──────────────────────────────────────────────
  const { upserted: newGsc } = diffIds(before.searchConsoleMetrics, after.searchConsoleMetrics);
  if (newGsc.length) {
    tasks.push(
      db
        .insert(schema.searchConsoleMetrics)
        .values(
          newGsc.map((g) => ({
            id: g.id,
            companyId: g.companyId,
            date: g.date,
            pagePath: g.pagePath,
            query: g.query,
            clicks: g.clicks,
            impressions: g.impressions,
            ctr: g.ctr,
            position: g.position,
            source: g.source,
          }))
        )
        .onConflictDoNothing()
    );
  }

  // ── Companies (settings changes) ───────────────────────────────────────────
  const { upserted: companies } = diffIds(before.companies, after.companies);
  for (const c of companies) {
    tasks.push(
      db
        .update(schema.companies)
        .set({
          name: c.name,
          tagline: c.tagline,
          logoUrl: c.logoUrl,
          faviconUrl: c.faviconUrl,
          description: c.description,
          primaryPhone: c.primaryPhone,
          secondaryPhone: c.secondaryPhone,
          whatsappNumber: c.whatsappNumber,
          whatsappDefaultMessage: c.whatsappDefaultMessage,
          email: c.email,
          address: c.address,
          city: c.city,
          state: c.state,
          pinCode: c.pinCode,
          googleMapsUrl: c.googleMapsUrl,
          operatingHours: c.operatingHours,
          emergencyAvailable: c.emergencyAvailable,
          gstNumber: c.gstNumber,
          primaryColor: c.primaryColor,
          secondaryColor: c.secondaryColor,
          isActive: c.isActive,
          isDefault: c.isDefault,
          updatedAt: new Date(),
        })
        .where(eq(schema.companies.id, c.id))
    );
  }

  // ── Services ───────────────────────────────────────────────────────────────
  const { upserted: svcRows, deletedIds: deletedSvcIds } = diffIds(before.services, after.services);
  for (const s of svcRows) {
    tasks.push(
      db
        .insert(schema.services)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.services.id,
          set: {
            name: s.name,
            shortDescription: s.shortDescription,
            fullDescription: s.fullDescription,
            startingPriceInr: s.startingPriceInr,
            isPublished: s.isPublished,
            sortOrder: s.sortOrder,
            updatedAt: new Date(),
          },
        })
    );
  }
  if (deletedSvcIds.length) {
    tasks.push(db.delete(schema.services).where(inArray(schema.services.id, deletedSvcIds)));
  }

  // ── Brands ─────────────────────────────────────────────────────────────────
  const { upserted: brandUpserts, deletedIds: deletedBrandIds } = diffIds(before.brands, after.brands);
  for (const b of brandUpserts) {
    tasks.push(
      db
        .insert(schema.acBrands)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.acBrands.id,
          set: {
            name: b.name,
            description: b.description,
            officialAuthorized: b.officialAuthorized,
            isPublished: b.isPublished,
            updatedAt: new Date(),
          },
        })
    );
  }
  if (deletedBrandIds.length) {
    tasks.push(db.delete(schema.acBrands).where(inArray(schema.acBrands.id, deletedBrandIds)));
  }

  // ── Locations ──────────────────────────────────────────────────────────────
  const { upserted: locUpserts, deletedIds: deletedLocIds } = diffIds(before.locations, after.locations);
  for (const l of locUpserts) {
    tasks.push(
      db
        .insert(schema.locations)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.locations.id,
          set: {
            isServiceAvailable: l.isServiceAvailable,
            isPublished: l.isPublished,
            pinCode: l.pinCode,
            serviceCoverage: l.serviceCoverage,
            description: l.description,
            updatedAt: new Date(),
          },
        })
    );
  }
  if (deletedLocIds.length) {
    tasks.push(db.delete(schema.locations).where(inArray(schema.locations.id, deletedLocIds)));
  }

  // ── Localities ─────────────────────────────────────────────────────────────
  const { upserted: areaUpserts, deletedIds: deletedAreaIds } = diffIds(before.localities, after.localities);
  for (const a of areaUpserts) {
    tasks.push(
      db
        .insert(schema.localities)
        .values({
          id: a.id,
          companyId: a.companyId,
          locationId: a.locationId,
          name: a.name,
          slug: a.slug,
          pinCode: a.pinCode,
          description: a.description,
          isPublished: a.isPublished,
        })
        .onConflictDoUpdate({
          target: schema.localities.id,
          set: {
            name: a.name,
            pinCode: a.pinCode,
            description: a.description,
            isPublished: a.isPublished,
          },
        })
    );
  }
  if (deletedAreaIds.length) {
    tasks.push(db.delete(schema.localities).where(inArray(schema.localities.id, deletedAreaIds)));
  }

  // ── Redirects ──────────────────────────────────────────────────────────────
  const { upserted: redirUpserts, deletedIds: deletedRedirIds } = diffIds(before.redirects, after.redirects);
  for (const r of redirUpserts) {
    tasks.push(
      db
        .insert(schema.redirects)
        .values({
          id: r.id,
          companyId: r.companyId,
          fromSlug: r.fromSlug,
          toSlug: r.toSlug,
          statusCode: r.statusCode,
        })
        .onConflictDoNothing()
    );
  }
  if (deletedRedirIds.length) {
    tasks.push(db.delete(schema.redirects).where(inArray(schema.redirects.id, deletedRedirIds)));
  }

  // ── Blog posts ─────────────────────────────────────────────────────────────
  const { upserted: blogUpserts } = diffIds(before.blogPosts, after.blogPosts);
  for (const b of blogUpserts) {
    tasks.push(
      db
        .insert(schema.blogPosts)
        .values({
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
        })
        .onConflictDoUpdate({
          target: schema.blogPosts.id,
          set: { status: b.status, updatedAt: new Date() },
        })
    );
  }

  // ── FAQs ───────────────────────────────────────────────────────────────────
  const { upserted: faqUpserts, deletedIds: deletedFaqIds } = diffIds(before.faqs, after.faqs);
  for (const f of faqUpserts) {
    tasks.push(
      db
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
        .onConflictDoNothing()
    );
  }
  if (deletedFaqIds.length) {
    tasks.push(db.delete(schema.faqs).where(inArray(schema.faqs.id, deletedFaqIds)));
  }

  // ── Report schedules ───────────────────────────────────────────────────────
  const { upserted: schedUpserts, deletedIds: deletedSchedIds } = diffIds(before.reportSchedules, after.reportSchedules);
  for (const r of schedUpserts) {
    tasks.push(
      db
        .insert(schema.reportSchedules)
        .values({
          id: r.id,
          companyId: r.companyId,
          reportType: r.reportType,
          frequency: r.frequency,
          recipientEmail: r.recipientEmail,
          format: r.format,
          isActive: r.isActive,
        })
        .onConflictDoNothing()
    );
  }
  if (deletedSchedIds.length) {
    tasks.push(db.delete(schema.reportSchedules).where(inArray(schema.reportSchedules.id, deletedSchedIds)));
  }

  // ── Service Jobs ───────────────────────────────────────────────────────────
  const { upserted: jobUpserts, deletedIds: deletedJobIds } = diffIds(before.serviceJobs, after.serviceJobs);
  for (const j of jobUpserts) {
    tasks.push(
      db
        .insert(schema.serviceJobs)
        .values({
          id: j.id,
          companyId: j.companyId,
          jobCode: j.jobCode,
          customerName: j.customerName,
          customerPhone: j.customerPhone,
          customerEmail: j.customerEmail,
          customerAddress: j.customerAddress,
          acBrand: j.acBrand,
          acModel: j.acModel,
          issueDescription: j.issueDescription,
          servicePerformed: j.servicePerformed,
          technicianName: j.technicianName,
          chargeAmountInr: j.chargeAmountInr,
          paymentStatus: j.paymentStatus,
          jobDate: j.jobDate,
          status: j.status,
          notes: j.notes,
        })
        .onConflictDoUpdate({
          target: schema.serviceJobs.id,
          set: {
            customerName: j.customerName,
            customerPhone: j.customerPhone,
            customerEmail: j.customerEmail,
            customerAddress: j.customerAddress,
            acBrand: j.acBrand,
            acModel: j.acModel,
            issueDescription: j.issueDescription,
            servicePerformed: j.servicePerformed,
            technicianName: j.technicianName,
            chargeAmountInr: j.chargeAmountInr,
            paymentStatus: j.paymentStatus,
            jobDate: j.jobDate,
            status: j.status,
            notes: j.notes,
            updatedAt: new Date(),
          },
        })
    );
  }
  if (deletedJobIds.length) {
    tasks.push(db.delete(schema.serviceJobs).where(inArray(schema.serviceJobs.id, deletedJobIds)));
  }

  await Promise.all(tasks);
}

// ── Backward-compat sync helpers (now no-ops — DB IS the store) ───────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncSeoPageToNeon(..._args: unknown[]): Promise<void> {}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncSeoKeywordToNeon(..._args: unknown[]): Promise<void> {}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteSeoKeywordFromNeon(..._args: unknown[]): Promise<void> {}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function syncSearchConsoleMetricsToNeon(..._args: unknown[]): Promise<void> {}
