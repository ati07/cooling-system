'use client';

import { useMemo, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import type { ActivityEventRecord, CompanyRecord } from '@/lib/types';
import { Button, Input, Select } from '@/components/ui/primitives';

export function ActivityLogsSection({
  events,
  companies,
  effectiveCompanyId,
  authToken,
}: {
  events: ActivityEventRecord[];
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  authToken?: string;
}) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('intent');
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);

  const companyMap = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const INTENT_EVENTS = new Set(['phone_click', 'whatsapp_click', 'form_submit', 'booking_cta']);
      if (eventFilter === 'intent' && !INTENT_EVENTS.has(e.eventName)) return false;
      if (eventFilter !== 'all' && eventFilter !== 'intent' && e.eventName !== eventFilter) return false;
      if (!q) return true;
      return (
        e.visitorId.toLowerCase().includes(q) ||
        e.pageUrl.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.elementName.toLowerCase().includes(q) ||
        e.eventName.toLowerCase().includes(q)
      );
    });
  }, [events, search, eventFilter]);

  const pageSize = 15;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  const visitorTimeline = useMemo(() => {
    if (!selectedVisitorId) return [];
    return events
      .filter((e) => e.visitorId === selectedVisitorId)
      .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  }, [events, selectedVisitorId]);

  function triggerExport(format: 'csv' | 'xlsx' | 'pdf') {
    const url = `/api/admin/export?type=activity&format=${format}&companyId=${encodeURIComponent(
      effectiveCompanyId
    )}`;
    fetch(url, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    })
      .then((res) => res.blob())
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `climacare-activity-${new Date().toISOString().slice(0, 10)}.${format}`;
        a.click();
      });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-3 top-3" aria-hidden="true" />
            <Input
              aria-label="Search activity logs"
              placeholder="Search visitor, page, city, element..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIndex(0);
              }}
              className="pl-8 w-64 h-9 text-xs"
            />
          </div>

          <Select
            aria-label="Filter by activity type"
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPageIndex(0);
            }}
            className="w-44 h-9 text-xs"
          >
            <option value="intent">Call · WhatsApp · Form</option>
            <option value="all">All Activities</option>
            <option value="phone_click">Phone Click</option>
            <option value="whatsapp_click">WhatsApp Click</option>
            <option value="booking_cta">Booking CTA</option>
            <option value="form_submit">Form Submit</option>
            <option value="page_view">Page View</option>
            <option value="scroll_milestone">Scroll Milestone</option>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => triggerExport('csv')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> CSV
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => triggerExport('xlsx')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> XLSX
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => triggerExport('pdf')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> PDF
          </Button>
        </div>
      </div>

      <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Company</th>
                <th className="py-3 px-4 font-medium">Visitor ID</th>
                <th className="py-3 px-4 font-medium">Activity</th>
                <th className="py-3 px-4 font-medium">Page</th>
                <th className="py-3 px-4 font-medium">Element</th>
                <th className="py-3 px-4 font-medium">Device</th>
                <th className="py-3 px-4 font-medium">Location</th>
                <th className="py-3 px-4 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#7D8796]">
                    No activity logs match the active filters.
                  </td>
                </tr>
              ) : (
                paged.map((evt) => (
                  <tr key={evt.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#A1AAB8] whitespace-nowrap">
                      {new Date(evt.occurredAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-white whitespace-nowrap">
                      {companyMap.get(evt.companyId) || evt.companyId}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedVisitorId(evt.visitorId)}
                        className="font-mono text-[#22D3EE] hover:underline cursor-pointer"
                      >
                        {evt.visitorId.slice(0, 12)}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-medium text-white whitespace-nowrap">
                      {evt.eventName}
                    </td>
                    <td className="py-2.5 px-4 text-[#CBD5E1] max-w-[200px] truncate">
                      {evt.pageUrl}
                    </td>
                    <td className="py-2.5 px-4 text-[#A1AAB8] whitespace-nowrap">
                      {evt.elementName || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-[#A1AAB8] whitespace-nowrap">
                      {evt.device} · {evt.browser}
                    </td>
                    <td className="py-2.5 px-4 text-[#A1AAB8] whitespace-nowrap">
                      {evt.city}, {evt.state}
                    </td>
                    <td className="py-2.5 px-4 text-[#A1AAB8] whitespace-nowrap">
                      {evt.trafficSource}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-white/8 flex items-center justify-between text-xs text-[#A1AAB8]">
          <span className="tabular-nums">
            Showing {paged.length} of {filtered.length} events
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={pageIndex === 0}
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <span className="font-mono tabular-nums">
              {pageIndex + 1} / {pageCount}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={pageIndex + 1 >= pageCount}
              onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Visitor Session Timeline Drawer */}
      {selectedVisitorId && (
        <div className="rounded-xl bg-[#121722] border border-[#3B82F6]/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Visitor Session Timeline · <span className="font-mono text-[#22D3EE]">{selectedVisitorId}</span>
              </h3>
              <p className="text-xs text-[#A1AAB8]">
                {visitorTimeline.length} recorded interactions
              </p>
            </div>
            <button
              type="button"
              aria-label="Close visitor timeline"
              onClick={() => setSelectedVisitorId(null)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-[#A1AAB8]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {visitorTimeline.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 text-xs py-2 border-b border-white/6"
              >
                <div>
                  <span className="font-semibold text-white">{item.eventName}</span>
                  <span className="text-[#A1AAB8]"> · {item.pageUrl} · {item.elementName}</span>
                </div>
                <span className="font-mono text-[#7D8796] tabular-nums shrink-0">
                  {new Date(item.occurredAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
