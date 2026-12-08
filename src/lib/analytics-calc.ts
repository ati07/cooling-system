import type {
  ActivityEventRecord,
  LeadRecord,
  VisitorSessionRecord,
} from '@/lib/types';

export type DateFilterPreset = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'custom';

export interface DateWindow {
  startMs: number;
  endMs: number;
  prevStartMs: number;
  prevEndMs: number;
}

export function resolveDateWindow(
  preset: DateFilterPreset,
  customStart?: string,
  customEnd?: string,
  nowMs: number = Date.now()
): DateWindow {
  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86400000;

  if (preset === 'today') {
    return {
      startMs: startOfToday,
      endMs: nowMs,
      prevStartMs: startOfToday - dayMs,
      prevEndMs: startOfToday - 1,
    };
  }
  if (preset === 'yesterday') {
    return {
      startMs: startOfToday - dayMs,
      endMs: startOfToday - 1,
      prevStartMs: startOfToday - 2 * dayMs,
      prevEndMs: startOfToday - dayMs - 1,
    };
  }
  if (preset === 'custom' && customStart && customEnd) {
    const s = new Date(customStart).getTime();
    const e = new Date(customEnd).getTime() + dayMs - 1;
    if (!Number.isNaN(s) && !Number.isNaN(e) && e >= s) {
      const span = e - s;
      return {
        startMs: s,
        endMs: e,
        prevStartMs: s - span - 1,
        prevEndMs: s - 1,
      };
    }
  }
  const days = preset === '7d' ? 7 : preset === '90d' ? 90 : 30;
  const startMs = nowMs - days * dayMs;
  return {
    startMs,
    endMs: nowMs,
    prevStartMs: startMs - days * dayMs,
    prevEndMs: startMs - 1,
  };
}

export interface DashboardMetricsSummary {
  totalVisitors: number;
  activeVisitors: number;
  uniqueVisitors: number;
  returningVisitors: number;
  pageViews: number;
  sessionsCount: number;
  avgSessionDurationSeconds: number;
  phoneClicks: number;
  whatsappClicks: number;
  emailClicks: number;
  formSubmissions: number;
  bookingsCount: number;
  leadsCount: number;
  conversionRatePct: number;
  previousPeriodLeads: number;
  previousPeriodSessions: number;
  topLandingPages: Array<{ page: string; count: number }>;
  topServicePages: Array<{ page: string; count: number }>;
  topBrands: Array<{ brand: string; count: number }>;
  topLocations: Array<{ city: string; visitors: number; leads: number }>;
  trafficSources: Array<{ source: string; count: number }>;
  devices: Array<{ device: string; count: number }>;
  dailyTrend: Array<{ date: string; visitors: number; leads: number; clicks: number }>;
}

function countByKey<T>(items: T[], getKey: (item: T) => string): Array<{ key: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = getKey(item) || 'Unknown';
    map.set(k, (map.get(k) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

export function computeDashboardMetrics(params: {
  companyId: string | 'all';
  sessions: VisitorSessionRecord[];
  events: ActivityEventRecord[];
  leads: LeadRecord[];
  preset: DateFilterPreset;
  customStart?: string;
  customEnd?: string;
  nowMs?: number;
}): DashboardMetricsSummary {
  const { companyId, sessions, events, leads, preset, customStart, customEnd, nowMs } = params;
  const win = resolveDateWindow(preset, customStart, customEnd, nowMs);

  const scopedSessions = sessions.filter(
    (s) => companyId === 'all' || s.companyId === companyId
  );
  const scopedEvents = events.filter(
    (e) => companyId === 'all' || e.companyId === companyId
  );
  const scopedLeads = leads.filter(
    (l) => companyId === 'all' || l.companyId === companyId
  );

  const currentSessions = scopedSessions.filter((s) => {
    const t = new Date(s.startedAt).getTime();
    return t >= win.startMs && t <= win.endMs;
  });
  const prevSessions = scopedSessions.filter((s) => {
    const t = new Date(s.startedAt).getTime();
    return t >= win.prevStartMs && t <= win.prevEndMs;
  });

  const currentEvents = scopedEvents.filter((e) => {
    const t = new Date(e.occurredAt).getTime();
    return t >= win.startMs && t <= win.endMs;
  });

  const currentLeads = scopedLeads.filter((l) => {
    const t = new Date(l.createdAt).getTime();
    return t >= win.startMs && t <= win.endMs;
  });
  const prevLeads = scopedLeads.filter((l) => {
    const t = new Date(l.createdAt).getTime();
    return t >= win.prevStartMs && t <= win.prevEndMs;
  });

  const uniqueVisitorSet = new Set(currentSessions.map((s) => s.anonymousId));
  const returningVisitors = currentSessions.filter((s) => s.isReturning).length;
  const activeCutoff = (nowMs ?? Date.now()) - 15 * 60 * 1000;
  const activeVisitors = scopedSessions.filter(
    (s) => s.isActive && new Date(s.lastActivityAt).getTime() >= activeCutoff
  ).length;

  const pageViews = currentEvents.filter((e) => e.eventName === 'page_view').length;
  const phoneClicks = currentEvents.filter((e) => e.eventName === 'phone_click').length;
  const whatsappClicks = currentEvents.filter((e) => e.eventName === 'whatsapp_click').length;
  const emailClicks = currentEvents.filter((e) => e.eventName === 'email_click').length;
  const formSubmissions = currentEvents.filter((e) => e.eventName === 'form_submit').length;
  const bookingsCount = currentLeads.filter((l) => l.source === 'booking_form').length;

  const totalDuration = currentSessions.reduce((acc, s) => acc + s.durationSeconds, 0);
  const avgSessionDurationSeconds =
    currentSessions.length > 0 ? Math.round(totalDuration / currentSessions.length) : 0;

  const totalVisitors = Math.max(uniqueVisitorSet.size, currentSessions.length);
  const conversionRatePct =
    currentSessions.length > 0
      ? Number(((currentLeads.length / currentSessions.length) * 100).toFixed(1))
      : 0;

  const topLandingPages = countByKey(currentSessions, (s) => s.landingPage)
    .slice(0, 6)
    .map((x) => ({ page: x.key, count: x.count }));

  const serviceEvents = currentEvents.filter((e) =>
    /service|repair|installation|cleaning|gas|amc|maintenance/i.test(e.pageUrl)
  );
  const topServicePages = countByKey(serviceEvents, (e) => e.pageUrl)
    .slice(0, 6)
    .map((x) => ({ page: x.key, count: x.count }));

  const topBrands = countByKey(
    currentLeads.filter((l) => Boolean(l.acBrand)),
    (l) => l.acBrand
  )
    .slice(0, 6)
    .map((x) => ({ brand: x.key, count: x.count }));

  const cityVisitorMap = new Map<string, { visitors: number; leads: number }>();
  for (const s of currentSessions) {
    const entry = cityVisitorMap.get(s.city) || { visitors: 0, leads: 0 };
    entry.visitors += 1;
    cityVisitorMap.set(s.city, entry);
  }
  for (const l of currentLeads) {
    const entry = cityVisitorMap.get(l.city) || { visitors: 0, leads: 0 };
    entry.leads += 1;
    cityVisitorMap.set(l.city, entry);
  }
  const topLocations = Array.from(cityVisitorMap.entries())
    .map(([city, counts]) => ({ city, ...counts }))
    .sort((a, b) => b.visitors + b.leads - (a.visitors + a.leads))
    .slice(0, 8);

  const trafficSources = countByKey(currentSessions, (s) => s.trafficSource).map((x) => ({
    source: x.key,
    count: x.count,
  }));
  const devices = countByKey(currentSessions, (s) => s.device).map((x) => ({
    device: x.key,
    count: x.count,
  }));

  const trendMap = new Map<string, { visitors: number; leads: number; clicks: number }>();
  for (const s of currentSessions) {
    const day = s.startedAt.slice(0, 10);
    const cur = trendMap.get(day) || { visitors: 0, leads: 0, clicks: 0 };
    cur.visitors += 1;
    trendMap.set(day, cur);
  }
  for (const l of currentLeads) {
    const day = l.createdAt.slice(0, 10);
    const cur = trendMap.get(day) || { visitors: 0, leads: 0, clicks: 0 };
    cur.leads += 1;
    trendMap.set(day, cur);
  }
  for (const e of currentEvents) {
    if (e.eventName === 'phone_click' || e.eventName === 'whatsapp_click') {
      const day = e.occurredAt.slice(0, 10);
      const cur = trendMap.get(day) || { visitors: 0, leads: 0, clicks: 0 };
      cur.clicks += 1;
      trendMap.set(day, cur);
    }
  }
  const dailyTrend = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, stats]) => ({ date, ...stats }));

  return {
    totalVisitors,
    activeVisitors,
    uniqueVisitors: uniqueVisitorSet.size,
    returningVisitors,
    pageViews,
    sessionsCount: currentSessions.length,
    avgSessionDurationSeconds,
    phoneClicks,
    whatsappClicks,
    emailClicks,
    formSubmissions,
    bookingsCount,
    leadsCount: currentLeads.length,
    conversionRatePct,
    previousPeriodLeads: prevLeads.length,
    previousPeriodSessions: prevSessions.length,
    topLandingPages,
    topServicePages,
    topBrands,
    topLocations,
    trafficSources,
    devices,
    dailyTrend,
  };
}
