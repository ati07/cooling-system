import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/db';
import { canAccessCompany, getSessionFromRequest } from '@/lib/auth';
import { computeDashboardMetrics, type DateFilterPreset } from '@/lib/analytics-calc';
import { getSearchConsoleConfig, summarizeSearchConsoleMetrics } from '@/lib/search-console';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requestedCompany = req.nextUrl.searchParams.get('companyId') || 'all';
  const preset = (req.nextUrl.searchParams.get('range') || '30d') as DateFilterPreset;
  const customStart = req.nextUrl.searchParams.get('start') || undefined;
  const customEnd = req.nextUrl.searchParams.get('end') || undefined;

  const store = await readStore();

  const allowedCompanies =
    session.role === 'super_admin'
      ? store.companies
      : store.companies.filter((c) => session.companyIds.includes(c.id));

  const effectiveCompanyId: string | 'all' =
    requestedCompany === 'all'
      ? session.role === 'super_admin'
        ? 'all'
        : allowedCompanies[0]?.id || ''
      : requestedCompany;

  if (effectiveCompanyId !== 'all' && !canAccessCompany(session, effectiveCompanyId)) {
    return NextResponse.json({ error: 'Forbidden company scope' }, { status: 403 });
  }

  const filterByTenant = <T extends { companyId: string }>(items: T[]) =>
    items.filter((item) => {
      if (session.role !== 'super_admin' && !session.companyIds.includes(item.companyId)) {
        return false;
      }
      if (effectiveCompanyId !== 'all' && item.companyId !== effectiveCompanyId) {
        return false;
      }
      return true;
    });

  const scopedSessions = filterByTenant(store.sessions);
  const scopedEvents = filterByTenant(store.events);
  const scopedLeads = filterByTenant(store.leads);

  const metrics = computeDashboardMetrics({
    companyId: effectiveCompanyId,
    sessions: scopedSessions,
    events: scopedEvents,
    leads: scopedLeads,
    preset,
    customStart,
    customEnd,
  });

  const companyComparisons = allowedCompanies.map((c) => ({
    companyId: c.id,
    companyName: c.name,
    ...computeDashboardMetrics({
      companyId: c.id,
      sessions: store.sessions,
      events: store.events,
      leads: store.leads,
      preset,
      customStart,
      customEnd,
    }),
  }));

  const scopedSearchConsole = filterByTenant(store.searchConsoleMetrics);
  const gscConfig = getSearchConsoleConfig();

  return NextResponse.json({
    sessionUser: {
      userId: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      companyIds: session.companyIds,
    },
    effectiveCompanyId,
    companies: allowedCompanies,
    metrics,
    companyComparisons,
    sessions: scopedSessions.slice(0, 100),
    events: scopedEvents.slice(0, 200),
    leads: scopedLeads,
    services: filterByTenant(store.services),
    brands: filterByTenant(store.brands),
    acTypes: filterByTenant(store.acTypes),
    locations: filterByTenant(store.locations),
    localities: filterByTenant(store.localities),
    pages: filterByTenant(store.pages),
    seoKeywords: filterByTenant(store.seoKeywords),
    searchConsoleMetrics: scopedSearchConsole,
    searchConsoleConfigured: gscConfig.configured,
    searchConsoleSiteUrl: gscConfig.siteUrl,
    searchConsoleSummary: summarizeSearchConsoleMetrics(scopedSearchConsole),
    redirects: filterByTenant(store.redirects),
    faqs: filterByTenant(store.faqs),
    testimonials: filterByTenant(store.testimonials),
    blogPosts: filterByTenant(store.blogPosts),
    emailNotifications: filterByTenant(store.emailNotifications),
    notificationTemplates: filterByTenant(store.notificationTemplates),
    reportSchedules: filterByTenant(store.reportSchedules),
    users:
      session.role === 'super_admin'
        ? store.users.map((u) => ({
            id: u.id,
            email: u.email,
            name: u.name,
            role: u.role,
            companyIds: u.companyIds,
            isActive: u.isActive,
            lastLoginAt: u.lastLoginAt,
            createdAt: u.createdAt,
          }))
        : [],
    auditLogs: store.auditLogs
      .filter((a) => !a.companyId || effectiveCompanyId === 'all' || a.companyId === effectiveCompanyId)
      .slice(0, 100),
    serviceJobs: filterByTenant(store.serviceJobs),
  });
}
