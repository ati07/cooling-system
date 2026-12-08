'use client';

import { useMemo, useState } from 'react';
import { Download, Search, Kanban, Table as TableIcon, X } from 'lucide-react';
import type { CompanyRecord, LeadRecord, LeadStatus } from '@/lib/types';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';

const STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Follow-up',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
  'Lost',
];

export function LeadsCrmSection({
  leads,
  companies,
  effectiveCompanyId,
  onLeadUpdated,
}: {
  leads: LeadRecord[];
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  onLeadUpdated: () => void;
}) {
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [staffInput, setStaffInput] = useState('');
  const [saving, setSaving] = useState(false);

  const companyMap = useMemo(() => new Map(companies.map((c) => [c.id, c.name])), [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.leadCode.toLowerCase().includes(q) ||
        l.customerName.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.requestedService.toLowerCase().includes(q) ||
        l.acBrand.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter]);

  async function updateLead(id: string, payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (selectedLead && selectedLead.id === id) {
          setSelectedLead(data.lead);
        }
        setNoteInput('');
        onLeadUpdated();
      }
    } finally {
      setSaving(false);
    }
  }

  function exportLeads(format: 'csv' | 'xlsx' | 'pdf') {
    window.location.href = `/api/admin/export?type=leads&format=${format}&companyId=${encodeURIComponent(
      effectiveCompanyId
    )}`;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-3 top-3" aria-hidden="true" />
            <Input
              aria-label="Search CRM leads"
              placeholder="Search lead code, name, phone, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 w-64 h-9 text-xs"
            />
          </div>

          <Select
            aria-label="Filter leads by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40 h-9 text-xs"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121722] border border-white/8">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-[#3B82F6] text-white' : 'text-[#A1AAB8] hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" aria-hidden="true" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#3B82F6] text-white' : 'text-[#A1AAB8] hover:text-white'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" aria-hidden="true" /> Kanban
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => exportLeads('csv')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> CSV
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => exportLeads('xlsx')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> XLSX
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => exportLeads('pdf')}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> PDF
          </Button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
                <tr>
                  <th className="py-3 px-4 font-medium">Lead ID</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Service &amp; Brand</th>
                  <th className="py-3 px-4 font-medium">City / Locality</th>
                  <th className="py-3 px-4 font-medium">Company</th>
                  <th className="py-3 px-4 font-medium">Staff</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono text-[#22D3EE] tabular-nums whitespace-nowrap">
                      {lead.leadCode}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-white">{lead.customerName}</p>
                      <p className="font-mono text-[11px] text-[#7D8796] tabular-nums">{lead.phone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-white">{lead.requestedService}</p>
                      <p className="text-[11px] text-[#7D8796]">
                        {lead.acBrand || 'Any Brand'} · {lead.acType || 'AC'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-[#CBD5E1]">
                      {lead.city} {lead.locality ? `· ${lead.locality}` : ''}
                    </td>
                    <td className="py-3 px-4 text-[#A1AAB8]">
                      {companyMap.get(lead.companyId) || lead.companyId}
                    </td>
                    <td className="py-3 px-4 text-[#A1AAB8]">{lead.assignedStaff}</td>
                    <td className="py-3 px-4">
                      <Select
                        aria-label={`Status for ${lead.customerName}`}
                        value={lead.status}
                        onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                        className="h-8 text-xs w-32"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelectedLead(lead);
                          setStaffInput(lead.assignedStaff);
                        }}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {STATUSES.map((colStatus) => {
            const colLeads = filtered.filter((l) => l.status === colStatus);
            return (
              <div
                key={colStatus}
                className="rounded-xl bg-[#121722] border border-white/8 p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-white">
                  <span>{colStatus}</span>
                  <span className="font-mono text-[#22D3EE] tabular-nums">{colLeads.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colLeads.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-lg bg-[#171D29] border border-white/8 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[#22D3EE] tabular-nums">{l.leadCode}</span>
                        <span className="text-[#7D8796]">{l.city}</span>
                      </div>
                      <p className="text-sm font-medium text-white">{l.customerName}</p>
                      <p className="text-xs text-[#A1AAB8]">{l.requestedService}</p>
                      <div className="pt-2 flex items-center justify-between gap-2">
                        <Select
                          aria-label={`Move ${l.leadCode} status`}
                          value={l.status}
                          onChange={(e) => updateLead(l.id, { status: e.target.value })}
                          className="h-7 text-[11px]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLead(l);
                            setStaffInput(l.assignedStaff);
                          }}
                          className="text-[11px] text-[#3B82F6] hover:underline shrink-0 cursor-pointer"
                        >
                          Notes
                        </button>
                      </div>
                    </div>
                  ))}
                  {colLeads.length === 0 && (
                    <p className="text-xs text-[#6B7688] py-4 text-center">No leads</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lead Detail & Notes Panel */}
      {selectedLead && (
        <div className="rounded-xl bg-[#121722] border border-[#3B82F6]/40 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-[#22D3EE] tabular-nums">{selectedLead.leadCode}</p>
              <h3 className="text-lg font-bold text-white mt-0.5">{selectedLead.customerName}</h3>
              <p className="text-xs text-[#A1AAB8]">
                {selectedLead.phone} · {selectedLead.email || 'No email'} · {selectedLead.city} ({selectedLead.pinCode})
              </p>
            </div>
            <button
              type="button"
              aria-label="Close lead details"
              onClick={() => setSelectedLead(null)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-[#A1AAB8]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-lg bg-[#171D29] border border-white/8 p-3.5 space-y-1">
              <p className="text-[#7D8796]">Service &amp; Unit</p>
              <p className="text-white font-medium">{selectedLead.requestedService}</p>
              <p className="text-[#A1AAB8]">{selectedLead.acBrand || 'Any'} · {selectedLead.acType}</p>
            </div>
            <div className="rounded-lg bg-[#171D29] border border-white/8 p-3.5 space-y-1">
              <p className="text-[#7D8796]">Appointment Preference</p>
              <p className="text-white font-medium tabular-nums">{selectedLead.preferredDate}</p>
              <p className="text-[#A1AAB8]">{selectedLead.preferredTime}</p>
            </div>
            <div className="rounded-lg bg-[#171D29] border border-white/8 p-3.5 space-y-2">
              <label htmlFor="crm-staff-input" className="text-[#7D8796] block">Assigned Technician / Staff</label>
              <div className="flex items-center gap-2">
                <Input
                  id="crm-staff-input"
                  value={staffInput}
                  onChange={(e) => setStaffInput(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => updateLead(selectedLead.id, { assignedStaff: staffInput })}
                >
                  Assign
                </Button>
              </div>
            </div>
          </div>

          {selectedLead.problemDescription && (
            <p className="text-xs text-[#CBD5E1] bg-[#171D29] border border-white/8 rounded-lg p-3.5">
              Problem Notes: {selectedLead.problemDescription}
            </p>
          )}

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-white">Internal CRM Notes</h4>
            <div className="flex gap-2">
              <Textarea
                aria-label="Add internal CRM note"
                rows={2}
                placeholder="Add follow-up update, technician observation, or call summary..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
              <Button
                type="button"
                disabled={saving || !noteInput.trim()}
                onClick={() => updateLead(selectedLead.id, { note: noteInput })}
                className="shrink-0"
              >
                Save Note
              </Button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {selectedLead.notes.map((n) => (
                <div key={n.id} className="text-xs rounded-lg bg-[#171D29] border border-white/6 p-3">
                  <p className="text-white">{n.note}</p>
                  <p className="text-[11px] text-[#7D8796] mt-1">
                    {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
