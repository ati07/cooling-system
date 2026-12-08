import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { readStore } from '@/db';
import { canAccessCompany, getSessionFromRequest } from '@/lib/auth';

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const type = req.nextUrl.searchParams.get('type') || 'leads'; // leads | activity | seo_pages | seo_keywords | gsc
  const format = req.nextUrl.searchParams.get('format') || 'csv'; // csv | xlsx | pdf
  const companyId = req.nextUrl.searchParams.get('companyId') || 'all';

  if (companyId !== 'all' && !canAccessCompany(session, companyId)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const store = await readStore();
  const companyMap = new Map(store.companies.map((c) => [c.id, c.name]));
  const pageMap = new Map(store.pages.map((p) => [p.id, p]));
  const serviceMap = new Map(store.services.map((s) => [s.id, s.name]));
  const brandMap = new Map(store.brands.map((b) => [b.id, b.name]));
  const locationMap = new Map(store.locations.map((l) => [l.id, l.city]));
  const localityMap = new Map(store.localities.map((a) => [a.id, a.name]));

  const inScope = (itemCompanyId: string) => {
    if (session.role !== 'super_admin' && !session.companyIds.includes(itemCompanyId)) return false;
    return companyId === 'all' || itemCompanyId === companyId;
  };

  const rows: Record<string, string | number>[] =
    type === 'activity'
      ? store.events
          .filter((e) => inScope(e.companyId))
          .slice(0, 500)
          .map((e) => ({
            Timestamp: e.occurredAt,
            Company: companyMap.get(e.companyId) || e.companyId,
            VisitorID: e.visitorId,
            Activity: e.eventName,
            Page: e.pageUrl,
            Element: e.elementName,
            Device: e.device,
            City: e.city,
            Source: e.trafficSource,
            SessionID: e.sessionId,
          }))
      : type === 'seo_pages'
      ? store.pages
          .filter((p) => inScope(p.companyId))
          .map((p) => ({
            Company: companyMap.get(p.companyId) || p.companyId,
            URL: `/${p.slug}/`,
            PageType: p.pageType,
            H1: p.h1,
            SEOTitle: p.seoTitle,
            MetaDescription: p.metaDescription,
            PrimaryKeyword: p.focusKeyword,
            SecondaryKeywords: (p.secondaryKeywords || []).join('; '),
            RelatedKeywords: (p.relatedKeywords || []).join('; '),
            SearchIntent: p.searchIntent,
            CanonicalURL: p.canonicalUrl,
            Robots: p.noindex ? 'noindex, follow' : p.robotsDirective,
            Status: p.status,
            UpdatedAt: p.updatedAt,
          }))
      : type === 'seo_keywords'
      ? store.seoKeywords
          .filter((k) => inScope(k.companyId))
          .map((k) => ({
            Company: companyMap.get(k.companyId) || k.companyId,
            Keyword: k.keyword,
            Type: k.keywordType,
            IsPrimary: k.isPrimary ? 'Yes' : 'No',
            SearchIntent: k.searchIntent,
            TargetPage: k.pageId ? `/${pageMap.get(k.pageId)?.slug || ''}/` : '',
            Service: k.serviceId ? serviceMap.get(k.serviceId) || '' : '',
            City: k.locationId ? locationMap.get(k.locationId) || '' : '',
            Locality: k.localityId ? localityMap.get(k.localityId) || '' : '',
            Brand: k.brandId ? brandMap.get(k.brandId) || '' : '',
            Notes: k.notes,
          }))
      : type === 'gsc'
      ? store.searchConsoleMetrics
          .filter((m) => inScope(m.companyId))
          .map((m) => ({
            Company: companyMap.get(m.companyId) || m.companyId,
            Date: m.date,
            Page: m.pagePath,
            Query: m.query,
            Clicks: m.clicks,
            Impressions: m.impressions,
            CTR_Pct: m.ctr,
            Position: m.position,
            Source: m.source,
          }))
      : store.leads
          .filter((l) => inScope(l.companyId))
          .map((l) => ({
            LeadCode: l.leadCode,
            Company: companyMap.get(l.companyId) || l.companyId,
            Customer: l.customerName,
            Phone: l.phone,
            City: l.city,
            Locality: l.locality,
            Brand: l.acBrand,
            Service: l.requestedService,
            Source: l.source,
            Status: l.status,
            Staff: l.assignedStaff,
            Created: l.createdAt,
          }));

  const filenameBase = `climacare-${type}-${new Date().toISOString().slice(0, 10)}`;

  if (format === 'xlsx') {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, type.toUpperCase());
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filenameBase}.xlsx"`,
      },
    });
  }

  if (format === 'pdf') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFontSize(14);
    doc.text(`ClimaGrid ${type.toUpperCase()} Report`, 36, 40);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toISOString()} | Records: ${rows.length}`, 36, 56);

    let y = 80;
    const headers = rows[0] ? Object.keys(rows[0]) : ['Message'];
    doc.setFontSize(8);
    doc.text(headers.join(' | ').slice(0, 145), 36, y);
    y += 14;

    for (const row of rows.slice(0, 35)) {
      const line = headers.map((h) => String(row[h] ?? '')).join(' | ');
      doc.text(line.slice(0, 145), 36, y);
      y += 13;
      if (y > 540) {
        doc.addPage();
        y = 40;
      }
    }

    const arrayBuf = doc.output('arraybuffer');
    return new NextResponse(new Uint8Array(arrayBuf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filenameBase}.pdf"`,
      },
    });
  }

  // Default CSV
  const headers = rows[0] ? Object.keys(rows[0]) : [];
  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => headers.map((h) => escapeCsv(r[h])).join(',')),
  ];
  return new NextResponse(csvLines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filenameBase}.csv"`,
    },
  });
}
