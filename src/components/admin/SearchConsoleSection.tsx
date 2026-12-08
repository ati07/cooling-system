'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
  SearchCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SearchConsoleSummary } from '@/lib/search-console';
import type { CompanyRecord, SearchConsoleMetricRecord } from '@/lib/types';
import { Button, Textarea } from '@/components/ui/primitives';

export function SearchConsoleSection({
  companies,
  effectiveCompanyId,
  configured,
  siteUrl,
  metrics,
  summary,
  onChanged,
}: {
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  configured: boolean;
  siteUrl: string;
  metrics: SearchConsoleMetricRecord[];
  summary: SearchConsoleSummary;
  onChanged: () => void;
}) {
  const targetCompanyId =
    effectiveCompanyId === 'all' ? companies[0]?.id || '' : effectiveCompanyId;

  const [csvText, setCsvText] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSyncApi() {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/search-console', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync', companyId: targetCompanyId, days: 28 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not sync Google Search Console API');
        return;
      }
      setStatusMsg(`Synced ${data.importedCount} rows from Google Search Console API.`);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleImportCsv(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/search-console', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import_csv',
          companyId: targetCompanyId,
          csvText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to parse Search Console CSV');
        return;
      }
      setCsvText('');
      setStatusMsg(`Imported ${data.importedCount} Search Console rows.`);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  async function handleClearMetrics() {
    setBusy(true);
    try {
      await fetch('/api/admin/search-console', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear', companyId: targetCompanyId }),
      });
      setStatusMsg('Cleared Search Console metrics for selected company.');
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Connection Status Banner */}
      <div className="rounded-xl bg-[#171D29] border border-white/10 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <SearchCheck className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>Google Search Console Integration</span>
            </div>
            <p className="text-xs text-[#A1AAB8] max-w-2xl">
              {configured
                ? `Connected to Search Console property: ${siteUrl}. Sync organic clicks, impressions, CTR, and average position directly from Google.`
                : 'Search Console API is not connected yet. Target keywords do not imply search rankings until verified by Search Console API sync or a real Search Console CSV export.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {configured ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> API Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                <AlertCircle className="w-4 h-4" aria-hidden="true" /> Not Connected (Set GSC Env Vars or Import CSV)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleSyncApi} disabled={busy}>
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
            Sync Search Console API
          </Button>
          {metrics.length > 0 && (
            <>
              <a
                href={`/api/admin/export?type=gsc&format=csv&companyId=${encodeURIComponent(
                  effectiveCompanyId
                )}`}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-[#3B82F6]"
              >
                <Download className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
                Export GSC CSV
              </a>
              <Button type="button" variant="secondary" onClick={handleClearMetrics} disabled={busy}>
                <Trash2 className="w-3.5 h-3.5 text-red-400" aria-hidden="true" /> Clear Data
              </Button>
            </>
          )}
        </div>

        {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
        {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
      </div>

      {/* Real Organic Metrics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
          <p className="text-xs text-[#A1AAB8]">Verified Organic Clicks</p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {summary.totalClicks}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
          <p className="text-xs text-[#A1AAB8]">Verified Impressions</p>
          <p className="font-mono text-2xl font-bold text-[#22D3EE] tabular-nums mt-1">
            {summary.totalImpressions}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
          <p className="text-xs text-[#A1AAB8]">Average CTR</p>
          <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
            {summary.totalImpressions > 0 ? `${summary.averageCtrPct}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5">
          <p className="text-xs text-[#A1AAB8]">Average Position</p>
          <p className="font-mono text-2xl font-bold text-[#3B82F6] tabular-nums mt-1">
            {summary.averagePosition !== null ? summary.averagePosition : '—'}
          </p>
        </div>
      </div>

      {/* CSV Importer for Genuine Search Console Exports */}
      <form
        onSubmit={handleImportCsv}
        className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Import Google Search Console Export (CSV)
            </h3>
            <p className="text-xs text-[#7D8796]">
              Upload or paste Queries/Pages CSV exported directly from Google Search Console Performance report.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#121722] border border-white/10 text-xs text-[#CBD5E1] hover:text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span>Choose CSV File</span>
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
          </label>
        </div>

        <Textarea
          rows={4}
          placeholder={`Top queries,Top pages,Clicks,Impressions,CTR,Position\n"AC repair in Lucknow",/ac-repair-service-center-lucknow/,0,0,0%,0`}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="font-mono text-xs"
        />
        <Button type="submit" size="sm" disabled={busy || !csvText.trim()}>
          Import Search Console CSV
        </Button>
      </form>

      {/* Top Queries & Top Landing Pages */}
      {metrics.length === 0 ? (
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-8 text-center space-y-2">
          <p className="text-sm font-medium text-white">No Search Console Data Recorded Yet</p>
          <p className="text-xs text-[#7D8796] max-w-xl mx-auto">
            Connect Google Search Console credentials in your environment or import a Search Console CSV above to inspect real search queries, impressions, clicks, CTR, and average ranking position.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8">
              <h3 className="text-sm font-semibold text-white">Top Search Queries</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
                  <tr>
                    <th className="py-2.5 px-4">Query</th>
                    <th className="py-2.5 px-4 text-right">Clicks</th>
                    <th className="py-2.5 px-4 text-right">Impr.</th>
                    <th className="py-2.5 px-4 text-right">CTR</th>
                    <th className="py-2.5 px-4 text-right">Pos.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {summary.topQueries.map((q) => (
                    <tr key={q.query} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-4 text-white">{q.query}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{q.clicks}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#A1AAB8]">{q.impressions}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">{q.ctrPct}%</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#22D3EE]">{q.avgPosition || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/8">
              <h3 className="text-sm font-semibold text-white">Top Organic Landing Pages</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
                  <tr>
                    <th className="py-2.5 px-4">Page Path</th>
                    <th className="py-2.5 px-4 text-right">Clicks</th>
                    <th className="py-2.5 px-4 text-right">Impr.</th>
                    <th className="py-2.5 px-4 text-right">CTR</th>
                    <th className="py-2.5 px-4 text-right">Pos.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {summary.topPages.map((p) => (
                    <tr key={p.pagePath} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-4 font-mono text-[#22D3EE]">{p.pagePath}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{p.clicks}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#A1AAB8]">{p.impressions}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400">{p.ctrPct}%</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#3B82F6]">{p.avgPosition || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
