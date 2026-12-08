import crypto from 'node:crypto';
import type { SearchConsoleMetricRecord } from '@/lib/types';

export interface SearchConsoleConfigStatus {
  configured: boolean;
  siteUrl: string;
  clientEmail: string;
}

export function getSearchConsoleConfig(): SearchConsoleConfigStatus {
  const siteUrl = (process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || '').trim();
  const clientEmail = (process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY || '').trim();
  return {
    configured: Boolean(siteUrl && clientEmail && privateKey),
    siteUrl,
    clientEmail,
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getGoogleAccessToken(clientEmail: string, rawPrivateKey: string): Promise<string> {
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );
  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status}): ${errText}`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Google OAuth response missing access_token');
  }
  return tokenJson.access_token;
}

export async function fetchSearchConsoleMetricsFromApi(params: {
  companyId: string;
  days?: number;
}): Promise<SearchConsoleMetricRecord[]> {
  const siteUrl = (process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || '').trim();
  const clientEmail = (process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY || '').trim();

  if (!siteUrl || !clientEmail || !privateKey) {
    throw new Error(
      'Google Search Console API credentials are not configured. Set GOOGLE_SEARCH_CONSOLE_SITE_URL, GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL, and GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY.'
    );
  }

  const days = params.days ?? 28;
  const endDate = new Date();
  const startDate = new Date(Date.now() - days * 86400000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const accessToken = await getGoogleAccessToken(clientEmail, privateKey);
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startDate: fmt(startDate),
      endDate: fmt(endDate),
      dimensions: ['date', 'page', 'query'],
      rowLimit: 500,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Search Console API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    rows?: Array<{
      keys?: string[];
      clicks?: number;
      impressions?: number;
      ctr?: number;
      position?: number;
    }>;
  };

  const syncedAt = new Date().toISOString();
  return (data.rows || []).map((row) => {
    const [dateStr = fmt(endDate), rawPage = '/', query = ''] = row.keys || [];
    let pagePath = rawPage;
    try {
      pagePath = new URL(rawPage).pathname || '/';
    } catch {
      pagePath = rawPage.startsWith('/') ? rawPage : `/${rawPage}`;
    }
    return {
      id: crypto.randomUUID(),
      companyId: params.companyId,
      date: dateStr,
      pagePath,
      query,
      clicks: Number(row.clicks || 0),
      impressions: Number(row.impressions || 0),
      ctr: Number(((row.ctr || 0) * 100).toFixed(2)),
      position: Number((row.position || 0).toFixed(1)),
      source: 'gsc_api',
      syncedAt,
    };
  });
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseSearchConsoleCsv(
  csvText: string,
  companyId: string
): SearchConsoleMetricRecord[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];
  const rawHeaders = splitCsvLine(lines[0]).map((h) => h.toLowerCase());

  const findCol = (candidates: string[]) =>
    rawHeaders.findIndex((h) => candidates.some((c) => h.includes(c)));

  const queryIdx = findCol(['top queries', 'query', 'keyword']);
  const pageIdx = findCol(['top pages', 'page', 'url']);
  const dateIdx = findCol(['date']);
  const clicksIdx = findCol(['clicks']);
  const impIdx = findCol(['impressions']);
  const ctrIdx = findCol(['ctr']);
  const posIdx = findCol(['position']);

  if (clicksIdx === -1 && impIdx === -1) {
    return [];
  }

  const today = new Date().toISOString().slice(0, 10);
  const syncedAt = new Date().toISOString();
  const rows: SearchConsoleMetricRecord[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const query = queryIdx >= 0 ? cols[queryIdx] || '' : '';
    let pagePath = pageIdx >= 0 ? cols[pageIdx] || '/' : '/';
    if (/^https?:\/\//i.test(pagePath)) {
      try {
        pagePath = new URL(pagePath).pathname || '/';
      } catch {
        // Keep as-is
      }
    } else if (pagePath && !pagePath.startsWith('/')) {
      pagePath = `/${pagePath}`;
    }

    if (!query && !pagePath) continue;

    const clicks = clicksIdx >= 0 ? Number(String(cols[clicksIdx] || '0').replace(/,/g, '')) || 0 : 0;
    const impressions =
      impIdx >= 0 ? Number(String(cols[impIdx] || '0').replace(/,/g, '')) || 0 : 0;
    const rawCtr = ctrIdx >= 0 ? String(cols[ctrIdx] || '0').replace('%', '').trim() : '';
    const ctr = rawCtr
      ? Number(rawCtr) || 0
      : impressions > 0
      ? Number(((clicks / impressions) * 100).toFixed(2))
      : 0;
    const position = posIdx >= 0 ? Number(cols[posIdx] || '0') || 0 : 0;
    const date = dateIdx >= 0 && cols[dateIdx] ? cols[dateIdx] : today;

    rows.push({
      id: crypto.randomUUID(),
      companyId,
      date,
      pagePath,
      query: query || '(page-level)',
      clicks,
      impressions,
      ctr: Number(ctr.toFixed(2)),
      position: Number(position.toFixed(1)),
      source: 'csv_import',
      syncedAt,
    });
  }

  return rows;
}

export interface SearchConsoleSummary {
  totalClicks: number;
  totalImpressions: number;
  averageCtrPct: number;
  averagePosition: number | null;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    ctrPct: number;
    avgPosition: number;
  }>;
  topPages: Array<{
    pagePath: string;
    clicks: number;
    impressions: number;
    ctrPct: number;
    avgPosition: number;
  }>;
}

export function summarizeSearchConsoleMetrics(
  metrics: SearchConsoleMetricRecord[]
): SearchConsoleSummary {
  if (metrics.length === 0) {
    return {
      totalClicks: 0,
      totalImpressions: 0,
      averageCtrPct: 0,
      averagePosition: null,
      topQueries: [],
      topPages: [],
    };
  }

  let totalClicks = 0;
  let totalImpressions = 0;
  let weightedPosSum = 0;
  let posWeight = 0;

  const queryMap = new Map<
    string,
    { clicks: number; impressions: number; posSum: number; weight: number }
  >();
  const pageMap = new Map<
    string,
    { clicks: number; impressions: number; posSum: number; weight: number }
  >();

  for (const row of metrics) {
    totalClicks += row.clicks;
    totalImpressions += row.impressions;
    const w = row.impressions > 0 ? row.impressions : 1;
    if (row.position > 0) {
      weightedPosSum += row.position * w;
      posWeight += w;
    }

    if (row.query && row.query !== '(page-level)') {
      const q = queryMap.get(row.query) || { clicks: 0, impressions: 0, posSum: 0, weight: 0 };
      q.clicks += row.clicks;
      q.impressions += row.impressions;
      if (row.position > 0) {
        q.posSum += row.position * w;
        q.weight += w;
      }
      queryMap.set(row.query, q);
    }

    const p = pageMap.get(row.pagePath) || { clicks: 0, impressions: 0, posSum: 0, weight: 0 };
    p.clicks += row.clicks;
    p.impressions += row.impressions;
    if (row.position > 0) {
      p.posSum += row.position * w;
      p.weight += w;
    }
    pageMap.set(row.pagePath, p);
  }

  const topQueries = Array.from(queryMap.entries())
    .map(([query, stats]) => ({
      query,
      clicks: stats.clicks,
      impressions: stats.impressions,
      ctrPct:
        stats.impressions > 0
          ? Number(((stats.clicks / stats.impressions) * 100).toFixed(2))
          : 0,
      avgPosition: stats.weight > 0 ? Number((stats.posSum / stats.weight).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
    .slice(0, 25);

  const topPages = Array.from(pageMap.entries())
    .map(([pagePath, stats]) => ({
      pagePath,
      clicks: stats.clicks,
      impressions: stats.impressions,
      ctrPct:
        stats.impressions > 0
          ? Number(((stats.clicks / stats.impressions) * 100).toFixed(2))
          : 0,
      avgPosition: stats.weight > 0 ? Number((stats.posSum / stats.weight).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
    .slice(0, 25);

  return {
    totalClicks,
    totalImpressions,
    averageCtrPct:
      totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0,
    averagePosition: posWeight > 0 ? Number((weightedPosSum / posWeight).toFixed(1)) : null,
    topQueries,
    topPages,
  };
}
