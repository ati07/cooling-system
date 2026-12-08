'use client';

import type { DashboardMetricsSummary } from '@/lib/analytics-calc';
import type { SearchConsoleSummary } from '@/lib/search-console';
import type { CompanyRecord } from '@/lib/types';

export interface CompanyComparisonRow extends DashboardMetricsSummary {
  companyId: string;
  companyName: string;
}

export function OverviewSection({
  metrics,
  companyComparisons,
  companies,
  showAllComparison,
  searchConsoleConfigured = false,
  searchConsoleSummary,
}: {
  metrics: DashboardMetricsSummary;
  companyComparisons: CompanyComparisonRow[];
  companies: CompanyRecord[];
  showAllComparison: boolean;
  searchConsoleConfigured?: boolean;
  searchConsoleSummary?: SearchConsoleSummary;
}) {
  const kpis = [
    { label: 'Total Visitors', value: metrics.totalVisitors, sub: `${metrics.uniqueVisitors} unique · ${metrics.returningVisitors} returning` },
    { label: 'Active Visitors', value: metrics.activeVisitors, sub: 'Active in last 15 mins' },
    { label: 'Page Views', value: metrics.pageViews, sub: `${metrics.sessionsCount} sessions` },
    { label: 'Avg Session Duration', value: `${metrics.avgSessionDurationSeconds}s`, sub: 'Real session average' },
    { label: 'Phone CTA Clicks (Intent)', value: metrics.phoneClicks, sub: 'Click intent only — not confirmed call' },
    { label: 'WhatsApp CTA Clicks (Intent)', value: metrics.whatsappClicks, sub: 'Click-to-chat intent — not confirmed lead' },
    { label: 'Verified Form Submissions', value: metrics.formSubmissions, sub: `${metrics.bookingsCount} confirmed booking forms` },
    { label: 'Verified Leads & Conv.', value: `${metrics.leadsCount} (${metrics.conversionRatePct}%)`, sub: `Prev period: ${metrics.previousPeriodLeads} verified leads` },
  ];

  const maxTrend = Math.max(
    1,
    ...metrics.dailyTrend.map((d) => Math.max(d.visitors, d.clicks, d.leads))
  );

  const hasGscData = Boolean(searchConsoleSummary && (searchConsoleSummary.totalImpressions > 0 || searchConsoleSummary.totalClicks > 0));

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-1.5"
          >
            <p className="text-xs text-[#A1AAB8]">{kpi.label}</p>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">{kpi.value}</p>
            <p className="text-[11px] text-[#7D8796]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Honest Search Console Organic Snapshot */}
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-white">
            Google Search Console Organic Performance
          </p>
          <p className="text-[11px] text-[#7D8796] mt-0.5">
            {hasGscData
              ? 'Verified search clicks, impressions, CTR, and average position from connected/imported Search Console data.'
              : searchConsoleConfigured
              ? 'Search Console API credentials are configured — open the Search Console tab to sync verified ranking & impression data.'
              : 'Not Connected — target SEO keywords do not represent verified rankings until Google Search Console API or CSV data is imported.'}
          </p>
        </div>
        {hasGscData && searchConsoleSummary ? (
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <span className="text-[#7D8796] block">Clicks</span>
              <span className="font-mono font-bold text-white tabular-nums">{searchConsoleSummary.totalClicks}</span>
            </div>
            <div>
              <span className="text-[#7D8796] block">Impressions</span>
              <span className="font-mono font-bold text-[#22D3EE] tabular-nums">{searchConsoleSummary.totalImpressions}</span>
            </div>
            <div>
              <span className="text-[#7D8796] block">CTR</span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">{searchConsoleSummary.averageCtrPct}%</span>
            </div>
            <div>
              <span className="text-[#7D8796] block">Avg Pos.</span>
              <span className="font-mono font-bold text-[#3B82F6] tabular-nums">
                {searchConsoleSummary.averagePosition ?? '—'}
              </span>
            </div>
          </div>
        ) : (
          <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-medium">
            {searchConsoleConfigured ? 'Ready to Sync' : 'Search Console Not Connected'}
          </span>
        )}
      </div>

      {/* Daily Trend Chart + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Daily Visitor, Click Intent &amp; Verified Lead Trend</h2>
            <div className="flex items-center gap-4 text-[11px] text-[#A1AAB8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6]" /> Visitors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#22D3EE]" /> CTA Clicks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Leads
              </span>
            </div>
          </div>

          {metrics.dailyTrend.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#7D8796]">
              No activity recorded inside this date range yet.
            </p>
          ) : (
            <div className="h-52 flex items-end gap-2 pt-4 overflow-x-auto">
              {metrics.dailyTrend.map((day) => {
                const vH = Math.max(8, Math.round((day.visitors / maxTrend) * 150));
                const cH = Math.max(4, Math.round((day.clicks / maxTrend) * 150));
                const lH = Math.max(4, Math.round((day.leads / maxTrend) * 150));
                return (
                  <div
                    key={day.date}
                    className="flex-1 min-w-[36px] flex flex-col items-center gap-1.5"
                    title={`${day.date}: ${day.visitors} visitors, ${day.clicks} clicks, ${day.leads} leads`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-40">
                      <div className="w-2.5 rounded-t bg-[#3B82F6]" style={{ height: `${vH}px` }} />
                      <div className="w-2.5 rounded-t bg-[#22D3EE]" style={{ height: `${cH}px` }} />
                      <div className="w-2.5 rounded-t bg-emerald-500" style={{ height: `${lH}px` }} />
                    </div>
                    <span className="font-mono text-[10px] text-[#7D8796] tabular-nums">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Traffic Sources</h3>
            {metrics.trafficSources.length === 0 ? (
              <p className="text-xs text-[#7D8796]">No session data in range.</p>
            ) : (
              <div className="space-y-2">
                {metrics.trafficSources.map((src) => (
                  <div key={src.source} className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">{src.source}</span>
                    <span className="font-mono text-white tabular-nums">{src.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/8 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Devices</h3>
            <div className="space-y-2">
              {metrics.devices.map((d) => (
                <div key={d.device} className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">{d.device}</span>
                  <span className="font-mono text-white tabular-nums">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Pages, Brands, Locations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
          <h3 className="text-xs font-semibold text-white">Top Landing Pages</h3>
          <div className="space-y-2 text-xs">
            {metrics.topLandingPages.map((p) => (
              <div key={p.page} className="flex items-center justify-between gap-2">
                <span className="text-[#A1AAB8] truncate">{p.page}</span>
                <span className="font-mono text-white tabular-nums shrink-0">{p.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
          <h3 className="text-xs font-semibold text-white">Top Service Pages</h3>
          <div className="space-y-2 text-xs">
            {metrics.topServicePages.map((p) => (
              <div key={p.page} className="flex items-center justify-between gap-2">
                <span className="text-[#A1AAB8] truncate">{p.page}</span>
                <span className="font-mono text-white tabular-nums shrink-0">{p.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
          <h3 className="text-xs font-semibold text-white">Top AC Brands (Leads)</h3>
          <div className="space-y-2 text-xs">
            {metrics.topBrands.length === 0 ? (
              <p className="text-[#7D8796]">No brand leads yet.</p>
            ) : (
              metrics.topBrands.map((b) => (
                <div key={b.brand} className="flex items-center justify-between gap-2">
                  <span className="text-[#A1AAB8] truncate">{b.brand}</span>
                  <span className="font-mono text-white tabular-nums shrink-0">{b.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
          <h3 className="text-xs font-semibold text-white">Top Locations</h3>
          <div className="space-y-2 text-xs">
            {metrics.topLocations.map((loc) => (
              <div key={loc.city} className="flex items-center justify-between gap-2">
                <span className="text-[#A1AAB8] truncate">{loc.city}</span>
                <span className="font-mono text-white tabular-nums shrink-0 text-[11px]">
                  {loc.visitors} visits · {loc.leads} leads
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Company Comparison */}
      {(showAllComparison || companies.length > 1) && (
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8">
            <h3 className="text-sm font-semibold text-white">Multi-Company Performance Comparison</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
                <tr>
                  <th className="py-3 px-4 font-medium">Company</th>
                  <th className="py-3 px-4 font-medium text-right">Visitors</th>
                  <th className="py-3 px-4 font-medium text-right">Page Views</th>
                  <th className="py-3 px-4 font-medium text-right">Phone Clicks</th>
                  <th className="py-3 px-4 font-medium text-right">WhatsApp Clicks</th>
                  <th className="py-3 px-4 font-medium text-right">Leads</th>
                  <th className="py-3 px-4 font-medium text-right">Conversion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {companyComparisons.map((row) => (
                  <tr key={row.companyId} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-medium text-white">{row.companyName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">{row.totalVisitors}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">{row.pageViews}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#22D3EE]">{row.phoneClicks}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">{row.whatsappClicks}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-white">{row.leadsCount}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#3B82F6]">{row.conversionRatePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
