'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  FileText,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Radio,
  Settings,
  Shield,
  Tag,
  Users,
  Wrench,
  X,
  ExternalLink,
  RefreshCw,
  KeyRound,
  SearchCheck,
} from 'lucide-react';
import type {
  ActivityEventRecord,
  AuditLogRecord,
  BlogPostRecord,
  BrandRecord,
  CompanyRecord,
  EmailNotificationRecord,
  FaqRecord,
  LeadRecord,
  LocalityRecord,
  LocationRecord,
  NotificationTemplateRecord,
  RedirectRecord,
  ReportScheduleRecord,
  RoleName,
  SearchConsoleMetricRecord,
  SeoKeywordRecord,
  SeoPageRecord,
  ServiceJobRecord,
  ServiceRecord,
  VisitorSessionRecord,
} from '@/lib/types';
import type { DateFilterPreset, DashboardMetricsSummary } from '@/lib/analytics-calc';
import type { SearchConsoleSummary } from '@/lib/search-console';
import { Button, Input, Select } from '@/components/ui/primitives';
import { OverviewSection, type CompanyComparisonRow } from './OverviewSection';
import { VisitorMapSection } from './VisitorMapSection';
import { ActivityLogsSection } from './ActivityLogsSection';
import { LeadsCrmSection } from './LeadsCrmSection';
import { CompaniesSection } from './CompaniesSection';
import { SeoCmsSection } from './SeoCmsSection';
import { SeoKeywordManager } from './SeoKeywordManager';
import { SearchConsoleSection } from './SearchConsoleSection';
import { CommsSystemSection, type SafeUserItem } from './CommsSystemSection';
import { ServiceJobsSection } from './ServiceJobsSection';
import { GMP_QUOTA_EXCEEDED_EVENT, installGmpQuotaListeners } from '@/lib/gmp-quota';

export type AdminTabKey =
  | 'overview'
  | 'live-visitors'
  | 'visitor-map'
  | 'activity-logs'
  | 'reports'
  | 'companies'
  | 'seo'
  | 'keywords'
  | 'search-console'
  | 'services'
  | 'brands'
  | 'locations'
  | 'blog'
  | 'faqs'
  | 'leads'
  | 'service-jobs'
  | 'communications'
  | 'users'
  | 'system';

interface OverviewPayload {
  sessionUser: {
    userId: string;
    email: string;
    name: string;
    role: RoleName;
    companyIds: string[];
  };
  effectiveCompanyId: string;
  companies: CompanyRecord[];
  metrics: DashboardMetricsSummary;
  companyComparisons: CompanyComparisonRow[];
  sessions: VisitorSessionRecord[];
  events: ActivityEventRecord[];
  leads: LeadRecord[];
  services: ServiceRecord[];
  brands: BrandRecord[];
  locations: LocationRecord[];
  localities: LocalityRecord[];
  pages: SeoPageRecord[];
  seoKeywords: SeoKeywordRecord[];
  searchConsoleMetrics: SearchConsoleMetricRecord[];
  searchConsoleConfigured: boolean;
  searchConsoleSiteUrl: string;
  searchConsoleSummary: SearchConsoleSummary;
  redirects: RedirectRecord[];
  faqs: FaqRecord[];
  blogPosts: BlogPostRecord[];
  emailNotifications: EmailNotificationRecord[];
  notificationTemplates: NotificationTemplateRecord[];
  reportSchedules: ReportScheduleRecord[];
  serviceJobs: ServiceJobRecord[];
  users: SafeUserItem[];
  auditLogs: AuditLogRecord[];
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ key: AdminTabKey; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: 'Dashboard',
    items: [
      { key: 'overview', label: 'Overview', icon: LayoutDashboard },
      { key: 'live-visitors', label: 'Live Visitors', icon: Radio },
      { key: 'visitor-map', label: 'Visitor Map', icon: MapIcon },
      { key: 'activity-logs', label: 'Activity Logs', icon: Activity },
      { key: 'reports', label: 'Reports & Exports', icon: BarChart3 },
    ],
  },
  {
    title: 'Companies',
    items: [{ key: 'companies', label: 'Companies & Domains', icon: Building2 }],
  },
  {
    title: 'Website & SEO Management',
    items: [
      { key: 'seo', label: 'SEO URL Engine', icon: Globe },
      { key: 'keywords', label: 'Keywords & Intent', icon: KeyRound },
      { key: 'search-console', label: 'Search Console', icon: SearchCheck },
      { key: 'services', label: 'Services', icon: Wrench },
      { key: 'brands', label: 'AC Brands', icon: Tag },
      { key: 'locations', label: 'Cities & Localities', icon: MapPin },
      { key: 'blog', label: 'Blog CMS', icon: FileText },
      { key: 'faqs', label: 'FAQs', icon: HelpCircle },
    ],
  },
  {
    title: 'Customer Management',
    items: [
      { key: 'leads', label: 'Leads & CRM', icon: Users },
      { key: 'service-jobs', label: 'Service Jobs', icon: Wrench },
    ],
  },
  {
    title: 'Communication & System',
    items: [
      { key: 'communications', label: 'Email & Templates', icon: Mail },
      { key: 'users', label: 'Users & Roles', icon: Shield },
      { key: 'system', label: 'Integrations & Audit', icon: Settings },
    ],
  },
];

export function AdminWorkspace({
  initialSection = 'overview',
  googleMapsApiKey = '',
}: {
  initialSection?: AdminTabKey;
  googleMapsApiKey?: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialSection);
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateFilterPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [data, setData] = useState<OverviewPayload | null>(null);
  const [health, setHealth] = useState<{
    databaseMode: string;
    integrations: Record<string, boolean>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);
  const [liveEvents, setLiveEvents] = useState<ActivityEventRecord[]>([]);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [notifications, setNotifications] = useState<ActivityEventRecord[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);

  const fetchOverview = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const qs = new URLSearchParams({
          companyId: companyFilter,
          range: dateRange,
        });
        if (dateRange === 'custom' && customStart && customEnd) {
          qs.set('start', customStart);
          qs.set('end', customEnd);
        }
        const [ovRes, healthRes] = await Promise.all([
          fetch(`/api/admin/overview?${qs.toString()}`),
          fetch('/api/health'),
        ]);
        if (cancelled) return;
        if (ovRes.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (ovRes.ok) {
          const json = (await ovRes.json()) as OverviewPayload;
          if (!cancelled) {
            setData(json);
            setLiveEvents(json.events);
          }
        }
        if (healthRes.ok) {
          const hJson = await healthRes.json();
          if (!cancelled) setHealth(hJson);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [companyFilter, dateRange, customStart, customEnd, reloadTick, router]);

  // Real-time SSE listener
  useEffect(() => {
    const es = new EventSource(
      `/api/admin/stream?companyId=${encodeURIComponent(companyFilter)}`
    );
    es.addEventListener('connected', () => setSseConnected(true));
    es.addEventListener('activity', (msg) => {
      try {
        const evt = JSON.parse(msg.data) as ActivityEventRecord;
        setLiveEvents((prev) => [evt, ...prev].slice(0, 250));
        if (evt.eventName === 'phone_click' || evt.eventName === 'whatsapp_click') {
          setNotifications((prev) => [evt, ...prev].slice(0, 20));
        }
      } catch {
        // Ignore parse error
      }
    });
    es.onerror = () => setSseConnected(false);
    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [companyFilter]);

  // Listen for Google Maps Platform demo quota exhaustion at top-level context
  useEffect(() => {
    installGmpQuotaListeners();
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener(GMP_QUOTA_EXCEEDED_EVENT, handleQuotaExceeded);
    return () => {
      window.removeEventListener(GMP_QUOTA_EXCEEDED_EVENT, handleQuotaExceeded);
    };
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  }

  function selectTab(tab: AdminTabKey) {
    setActiveTab(tab);
    setMobileNavOpen(false);
    const urlPath = tab === 'overview' ? '/admin' : `/admin/${tab}`;
    window.history.replaceState(null, '', urlPath);
  }

  const activeNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === activeTab)?.label || 'Overview';

  return (
    <div className="h-screen overflow-hidden bg-[#090B10] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#121722] border-r border-white/8">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/8">
          <Link href="/admin" className="text-base font-bold tracking-tight text-white">
            ClimaGrid Admin
          </Link>
        </div>

        <nav aria-label="Admin Sidebar" className="flex-1 overflow-y-auto p-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[11px] font-medium text-[#7D8796]">{group.title}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectTab(item.key)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3B82F6] text-white'
                        : 'text-[#A1AAB8] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/8 space-y-3 text-xs">
          {data?.sessionUser && (
            <div>
              <p className="font-medium text-white truncate">{data.sessionUser.name}</p>
              <p className="text-[11px] text-[#7D8796] truncate">
                {data.sessionUser.email} · {data.sessionUser.role}
              </p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1 h-8 rounded-lg bg-[#171D29] border border-white/10 text-[#CBD5E1] hover:text-white"
            >
              <ExternalLink className="w-3 h-3" aria-hidden="true" /> Public Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign Out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#171D29] border border-white/10 text-[#A1AAB8] hover:text-red-400 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {quotaExceeded && (
          <div
            role="alert"
            className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
          >
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Top Bar */}
        <header className="min-h-16 bg-[#121722]/90 backdrop-blur border-b border-white/8 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle admin menu"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-2 rounded-lg border border-white/10 text-white"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white">{activeNavLabel}</h1>
              <p className="text-[11px] text-[#7D8796] flex items-center gap-2">
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${
                    sseConnected ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{sseConnected ? 'Live stream active' : 'Connecting stream...'}</span>
                <span>·</span>
                <span>{health?.databaseMode === 'neon-postgresql' ? 'Neon PostgreSQL' : 'Local Store'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications (${notifications.length} unread)`}
                onClick={() => setNotifOpen((p) => !p)}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#171D29] border border-white/10 text-[#A1AAB8] hover:text-white cursor-pointer"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-11 w-80 bg-[#171D29] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Intent Notifications</span>
                    <button
                      type="button"
                      onClick={() => { setNotifications([]); setNotifOpen(false); }}
                      className="text-[10px] text-[#7D8796] hover:text-white cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[#7D8796]">No new notifications</p>
                  ) : (
                    <ul className="max-h-80 overflow-y-auto divide-y divide-white/6">
                      {notifications.map((n) => (
                        <li key={n.id} className="px-4 py-3 flex items-start gap-3 hover:bg-white/[0.03]">
                          <span className={`mt-0.5 shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${n.eventName === 'whatsapp_click' ? 'bg-emerald-600/20 text-emerald-400' : 'bg-blue-600/20 text-blue-400'}`}>
                            {n.eventName === 'whatsapp_click'
                              ? <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              : <Phone className="w-3.5 h-3.5" aria-hidden="true" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-white">
                              {n.eventName === 'whatsapp_click' ? 'WhatsApp Click' : 'Call Click'}
                            </p>
                            <p className="text-[11px] text-[#A1AAB8] truncate">{n.city}, {n.state} · {n.device}</p>
                            <p className="text-[11px] text-[#7D8796]">{new Date(n.occurredAt).toLocaleTimeString()}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="px-4 py-2.5 border-t border-white/8">
                    <button
                      type="button"
                      onClick={() => { selectTab('activity-logs'); setNotifOpen(false); }}
                      className="text-[11px] text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      View all in Activity Logs →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {data && (
              <Select
                aria-label="Filter by Company Tenant"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="w-48 h-9 text-xs"
              >
                {data.sessionUser.role === 'super_admin' && (
                  <option value="all">All Companies ({data.companies.length})</option>
                )}
                {data.companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}

            <Select
              aria-label="Date Range Filter"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateFilterPreset)}
              className="w-36 h-9 text-xs"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="custom">Custom Range</option>
            </Select>

            {dateRange === 'custom' && (
              <div className="flex items-center gap-1.5">
                <Input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 w-36 text-xs"
                />
                <Input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 w-36 text-xs"
                />
              </div>
            )}

            <Button type="button" size="sm" variant="secondary" onClick={fetchOverview}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#121722] border-b border-white/10 p-4 grid grid-cols-2 gap-2">
            {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => selectTab(item.key)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium ${
                  activeTab === item.key ? 'bg-[#3B82F6] text-white' : 'text-[#A1AAB8] bg-[#171D29]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {!data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-28 rounded-xl bg-[#171D29] border border-white/8 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewSection
                  metrics={data.metrics}
                  companyComparisons={data.companyComparisons}
                  companies={data.companies}
                  showAllComparison={companyFilter === 'all'}
                  searchConsoleConfigured={data.searchConsoleConfigured}
                  searchConsoleSummary={data.searchConsoleSummary}
                />
              )}

              {activeTab === 'live-visitors' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
                      <p className="text-xs text-[#A1AAB8]">Active Sessions Now</p>
                      <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
                        {data.metrics.activeVisitors}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
                      <p className="text-xs text-[#A1AAB8]">Live Event Stream Buffer</p>
                      <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
                        {liveEvents.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
                      <p className="text-xs text-[#A1AAB8]">Stream Connection</p>
                      <p className="text-base font-semibold text-[#22D3EE] mt-1.5">
                        {sseConnected ? 'Connected (SSE)' : 'Reconnecting...'}
                      </p>
                    </div>
                  </div>
                  <ActivityLogsSection
                    events={liveEvents}
                    companies={data.companies}
                    effectiveCompanyId={data.effectiveCompanyId}
                  />
                </div>
              )}

              {activeTab === 'visitor-map' && (
                <VisitorMapSection
                  sessions={data.sessions}
                  events={liveEvents}
                  leads={data.leads}
                  locations={data.locations}
                  hasGoogleMapsKey={Boolean(googleMapsApiKey || health?.integrations?.googleMaps)}
                  googleMapsApiKey={googleMapsApiKey}
                  quotaExceeded={quotaExceeded}
                />
              )}

              {activeTab === 'activity-logs' && (
                <ActivityLogsSection
                  events={liveEvents}
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                />
              )}

              {activeTab === 'leads' && (
                <LeadsCrmSection
                  leads={data.leads}
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                  onLeadUpdated={fetchOverview}
                />
              )}

              {activeTab === 'service-jobs' && (
                <ServiceJobsSection
                  jobs={data.serviceJobs}
                  companyId={data.effectiveCompanyId === 'all' ? (data.companies[0]?.id ?? '') : data.effectiveCompanyId}
                  onChanged={fetchOverview}
                />
              )}

              {activeTab === 'companies' && (
                <CompaniesSection
                  companies={data.companies}
                  isSuperAdmin={data.sessionUser.role === 'super_admin'}
                  onChanged={fetchOverview}
                />
              )}

              {activeTab === 'keywords' && (
                <SeoKeywordManager
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                  keywords={data.seoKeywords || []}
                  pages={data.pages}
                  services={data.services}
                  brands={data.brands}
                  locations={data.locations}
                  localities={data.localities}
                  onChanged={fetchOverview}
                />
              )}

              {activeTab === 'search-console' && (
                <SearchConsoleSection
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                  configured={Boolean(data.searchConsoleConfigured)}
                  siteUrl={data.searchConsoleSiteUrl || ''}
                  metrics={data.searchConsoleMetrics || []}
                  summary={
                    data.searchConsoleSummary || {
                      totalClicks: 0,
                      totalImpressions: 0,
                      averageCtrPct: 0,
                      averagePosition: null,
                      topQueries: [],
                      topPages: [],
                    }
                  }
                  onChanged={fetchOverview}
                />
              )}

              {(activeTab === 'seo' ||
                activeTab === 'services' ||
                activeTab === 'brands' ||
                activeTab === 'locations' ||
                activeTab === 'blog' ||
                activeTab === 'faqs') && (
                <SeoCmsSection
                  tab={activeTab}
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                  pages={data.pages}
                  redirects={data.redirects}
                  services={data.services}
                  brands={data.brands}
                  locations={data.locations}
                  localities={data.localities}
                  blogPosts={data.blogPosts}
                  faqs={data.faqs}
                  onChanged={fetchOverview}
                />
              )}

              {(activeTab === 'communications' ||
                activeTab === 'reports' ||
                activeTab === 'users' ||
                activeTab === 'system') && (
                <CommsSystemSection
                  tab={activeTab}
                  companies={data.companies}
                  effectiveCompanyId={data.effectiveCompanyId}
                  emailNotifications={data.emailNotifications}
                  templates={data.notificationTemplates}
                  reportSchedules={data.reportSchedules}
                  users={data.users}
                  auditLogs={data.auditLogs}
                  healthStatus={health}
                  isSuperAdmin={data.sessionUser.role === 'super_admin'}
                  onChanged={fetchOverview}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
