import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore, syncSearchConsoleMetricsToNeon } from '@/db';
import { canAccessCompany, getSessionFromRequest } from '@/lib/auth';
import {
  fetchSearchConsoleMetricsFromApi,
  getSearchConsoleConfig,
  parseSearchConsoleCsv,
  summarizeSearchConsoleMetrics,
} from '@/lib/search-console';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const companyId = req.nextUrl.searchParams.get('companyId') || 'all';
  if (companyId !== 'all' && !canAccessCompany(session, companyId)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const store = await readStore();
  const scoped = store.searchConsoleMetrics.filter((m) => {
    if (session.role !== 'super_admin' && !session.companyIds.includes(m.companyId)) return false;
    return companyId === 'all' || m.companyId === companyId;
  });

  const config = getSearchConsoleConfig();
  return NextResponse.json({
    configured: config.configured,
    siteUrl: config.siteUrl,
    metrics: scoped,
    summary: summarizeSearchConsoleMetrics(scoped),
  });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = (await req.json()) as {
      action: 'sync' | 'import_csv' | 'clear';
      companyId: string;
      csvText?: string;
      days?: number;
    };

    if (!body.companyId || !canAccessCompany(session, body.companyId)) {
      return NextResponse.json({ error: 'Forbidden company scope' }, { status: 403 });
    }

    if (body.action === 'sync') {
      const config = getSearchConsoleConfig();
      if (!config.configured) {
        return NextResponse.json(
          {
            error:
              'Google Search Console API credentials are not configured. Add GOOGLE_SEARCH_CONSOLE_SITE_URL, GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL, and GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY, or import an exported Search Console CSV file below.',
          },
          { status: 400 }
        );
      }

      const rows = await fetchSearchConsoleMetricsFromApi({
        companyId: body.companyId,
        days: body.days || 28,
      });

      await mutateStore((data) => {
        data.searchConsoleMetrics = [
          ...rows,
          ...data.searchConsoleMetrics.filter(
            (m) => !(m.companyId === body.companyId && m.source === 'gsc_api')
          ),
        ];
        data.auditLogs.unshift({
          id: crypto.randomUUID(),
          companyId: body.companyId,
          actorEmail: session.email,
          action: 'GSC_API_SYNCED',
          entityType: 'search_console',
          entityId: body.companyId,
          details: { rows: rows.length },
          createdAt: new Date().toISOString(),
        });
      });

      await syncSearchConsoleMetricsToNeon(rows);
      return NextResponse.json({
        ok: true,
        importedCount: rows.length,
        summary: summarizeSearchConsoleMetrics(rows),
      });
    }

    if (body.action === 'import_csv') {
      const csvText = String(body.csvText || '');
      const rows = parseSearchConsoleCsv(csvText, body.companyId);
      if (rows.length === 0) {
        return NextResponse.json(
          {
            error:
              'No valid Search Console rows found. CSV must include Clicks/Impressions columns alongside Query or Page columns.',
          },
          { status: 400 }
        );
      }

      await mutateStore((data) => {
        data.searchConsoleMetrics = [...rows, ...data.searchConsoleMetrics];
        data.auditLogs.unshift({
          id: crypto.randomUUID(),
          companyId: body.companyId,
          actorEmail: session.email,
          action: 'GSC_CSV_IMPORTED',
          entityType: 'search_console',
          entityId: body.companyId,
          details: { rows: rows.length },
          createdAt: new Date().toISOString(),
        });
      });

      await syncSearchConsoleMetricsToNeon(rows);
      return NextResponse.json({
        ok: true,
        importedCount: rows.length,
        summary: summarizeSearchConsoleMetrics(rows),
      });
    }

    if (body.action === 'clear') {
      await mutateStore((data) => {
        data.searchConsoleMetrics = data.searchConsoleMetrics.filter(
          (m) => m.companyId !== body.companyId
        );
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported Search Console action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Search Console operation failed' },
      { status: 400 }
    );
  }
}
