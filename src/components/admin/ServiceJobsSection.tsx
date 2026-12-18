'use client';

import { useState, useMemo } from 'react';
import {
  Briefcase,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import type { ServiceJobRecord, ServiceJobStatus, ServiceJobPaymentStatus } from '@/lib/types';

const JOB_STATUSES: ServiceJobStatus[] = ['Pending', 'In Progress', 'Completed', 'Cancelled'];
const PAYMENT_STATUSES: { value: ServiceJobPaymentStatus; label: string }[] = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partially Paid' },
  { value: 'paid', label: 'Paid' },
];

const STATUS_COLORS: Record<ServiceJobStatus, string> = {
  Pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'In Progress': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  Completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Cancelled: 'bg-red-500/15 text-red-400 border-red-500/30',
};

const PAYMENT_COLORS: Record<ServiceJobPaymentStatus, string> = {
  unpaid: 'text-red-400',
  partial: 'text-amber-400',
  paid: 'text-emerald-400',
};

const EMPTY_FORM = {
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  customerAddress: '',
  acBrand: '',
  acModel: '',
  issueDescription: '',
  servicePerformed: '',
  technicianName: '',
  chargeAmountInr: '',
  paymentStatus: 'unpaid' as ServiceJobPaymentStatus,
  jobDate: new Date().toISOString().slice(0, 10),
  status: 'Pending' as ServiceJobStatus,
  notes: '',
};

type FormState = typeof EMPTY_FORM;

interface Props {
  jobs: ServiceJobRecord[];
  companyId: string;
  onChanged: () => void;
}

export function ServiceJobsSection({ jobs, companyId, onChanged }: Props) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ServiceJobStatus | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<ServiceJobRecord | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    return jobs.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          j.customerName.toLowerCase().includes(q) ||
          j.customerPhone.includes(q) ||
          j.jobCode.toLowerCase().includes(q) ||
          j.technicianName.toLowerCase().includes(q) ||
          j.issueDescription.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [jobs, search, statusFilter]);

  const stats = useMemo(() => {
    const total = jobs.length;
    const completed = jobs.filter((j) => j.status === 'Completed').length;
    const pending = jobs.filter((j) => j.status === 'Pending' || j.status === 'In Progress').length;
    const revenue = jobs
      .filter((j) => j.status === 'Completed')
      .reduce((sum, j) => sum + j.chargeAmountInr, 0);
    return { total, completed, pending, revenue };
  }, [jobs]);

  function openCreate() {
    setEditingJob(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(job: ServiceJobRecord) {
    setEditingJob(job);
    setForm({
      customerName: job.customerName,
      customerPhone: job.customerPhone,
      customerEmail: job.customerEmail,
      customerAddress: job.customerAddress,
      acBrand: job.acBrand,
      acModel: job.acModel,
      issueDescription: job.issueDescription,
      servicePerformed: job.servicePerformed,
      technicianName: job.technicianName,
      chargeAmountInr: String(job.chargeAmountInr),
      paymentStatus: job.paymentStatus,
      jobDate: job.jobDate,
      status: job.status,
      notes: job.notes,
    });
    setError('');
    setModalOpen(true);
  }

  function set(field: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave() {
    if (!form.customerName.trim()) { setError('Customer name is required'); return; }
    if (!form.customerPhone.trim()) { setError('Phone number is required'); return; }
    if (!form.customerAddress.trim()) { setError('Address is required'); return; }
    if (!form.issueDescription.trim()) { setError('Issue description is required'); return; }

    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        chargeAmountInr: Number(form.chargeAmountInr) || 0,
        ...(editingJob ? { id: editingJob.id } : {}),
      };
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'service_job',
          action: editingJob ? 'update' : 'create',
          companyId,
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); return; }
      setModalOpen(false);
      onChanged();
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this service job? This cannot be undone.')) return;
    setDeleting(id);
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'service_job', action: 'delete', companyId, payload: { id } }),
      });
      if (res.ok) onChanged();
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <div className="flex items-center gap-2 text-[#A1AAB8] text-xs mb-1">
            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Total Jobs</span>
          </div>
          <p className="font-mono text-2xl font-bold text-white tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <div className="flex items-center gap-2 text-[#A1AAB8] text-xs mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Completed</span>
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">{stats.completed}</p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <div className="flex items-center gap-2 text-[#A1AAB8] text-xs mb-1">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Active</span>
          </div>
          <p className="font-mono text-2xl font-bold text-amber-400 tabular-nums">{stats.pending}</p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <div className="flex items-center gap-2 text-[#A1AAB8] text-xs mb-1">
            <CircleDollarSign className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Revenue (Completed)</span>
          </div>
          <p className="font-mono text-2xl font-bold text-[#22D3EE] tabular-nums">
            ₹{stats.revenue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#7D8796]" aria-hidden="true" />
            <Input
              placeholder="Search jobs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 w-56 text-xs"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ServiceJobStatus | 'all')}
            className="h-9 text-xs w-40"
          >
            <option value="all">All Statuses</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Job</span>
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/8 text-[#7D8796]">
                <th className="text-left px-4 py-3 font-medium">Job #</th>
                <th className="text-left px-4 py-3 font-medium">Customer</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Issue</th>
                <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Technician</th>
                <th className="text-left px-4 py-3 font-medium">Charge</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">Date</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-[#7D8796]">
                    {jobs.length === 0 ? 'No service jobs yet. Click "New Job" to add one.' : 'No jobs match your filters.'}
                  </td>
                </tr>
              )}
              {filtered.map((job) => (
                <tr key={job.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono text-[#22D3EE]">{job.jobCode}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{job.customerName}</p>
                    <p className="text-[#7D8796]">{job.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell max-w-[200px]">
                    <p className="text-[#A1AAB8] truncate" title={job.issueDescription}>{job.issueDescription}</p>
                    {job.acBrand && <p className="text-[#7D8796]">{job.acBrand}{job.acModel ? ` · ${job.acModel}` : ''}</p>}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-[#A1AAB8]">
                    {job.technicianName || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-0.5 font-mono font-semibold text-white">
                      <IndianRupee className="w-3 h-3" aria-hidden="true" />
                      {job.chargeAmountInr.toLocaleString('en-IN')}
                    </div>
                    <span className={`text-[10px] font-medium ${PAYMENT_COLORS[job.paymentStatus]}`}>
                      {PAYMENT_STATUSES.find((p) => p.value === job.paymentStatus)?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-medium ${STATUS_COLORS[job.status]}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-[#7D8796] font-mono">
                    {job.jobDate}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(job)}
                        className="p-1.5 rounded-lg text-[#7D8796] hover:text-[#3B82F6] hover:bg-[#3B82F6]/10 transition-colors"
                        aria-label="Edit job"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(job.id)}
                        disabled={deleting === job.id}
                        className="p-1.5 rounded-lg text-[#7D8796] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        aria-label="Delete job"
                      >
                        {deleting === job.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#171D29] border border-white/10 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
              <h2 className="text-base font-semibold text-white">
                {editingJob ? `Edit Job · ${editingJob.jobCode}` : 'New Service Job'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#7D8796] hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Customer Details */}
              <div>
                <p className="text-xs font-semibold text-[#22D3EE] uppercase tracking-wide mb-3">Customer Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Name <span className="text-red-400">*</span></label>
                    <Input value={form.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Customer full name" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Phone <span className="text-red-400">*</span></label>
                    <Input value={form.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} placeholder="+91 98765 43210" type="tel" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Email</label>
                    <Input value={form.customerEmail} onChange={(e) => set('customerEmail', e.target.value)} placeholder="customer@email.com" type="email" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Address <span className="text-red-400">*</span></label>
                    <Input value={form.customerAddress} onChange={(e) => set('customerAddress', e.target.value)} placeholder="House / Street / Locality" />
                  </div>
                </div>
              </div>

              {/* AC Details */}
              <div>
                <p className="text-xs font-semibold text-[#22D3EE] uppercase tracking-wide mb-3">AC Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">AC Brand</label>
                    <Input value={form.acBrand} onChange={(e) => set('acBrand', e.target.value)} placeholder="e.g. Daikin, Voltas" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">AC Model</label>
                    <Input value={form.acModel} onChange={(e) => set('acModel', e.target.value)} placeholder="e.g. 1.5T 3-Star Inverter" />
                  </div>
                </div>
              </div>

              {/* Issue & Service */}
              <div>
                <p className="text-xs font-semibold text-[#22D3EE] uppercase tracking-wide mb-3">Issue & Service</p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Issue Description <span className="text-red-400">*</span></label>
                    <Textarea
                      value={form.issueDescription}
                      onChange={(e) => set('issueDescription', e.target.value)}
                      placeholder="Describe the problem reported by the customer..."
                      rows={2}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Service Performed</label>
                    <Textarea
                      value={form.servicePerformed}
                      onChange={(e) => set('servicePerformed', e.target.value)}
                      placeholder="What service / repair was done..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              {/* Assignment & Billing */}
              <div>
                <p className="text-xs font-semibold text-[#22D3EE] uppercase tracking-wide mb-3">Assignment & Billing</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Technician Name</label>
                    <Input value={form.technicianName} onChange={(e) => set('technicianName', e.target.value)} placeholder="Who fixed the issue?" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Job Date</label>
                    <Input type="date" value={form.jobDate} onChange={(e) => set('jobDate', e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Charge Amount (₹)</label>
                    <Input
                      type="number"
                      min="0"
                      value={form.chargeAmountInr}
                      onChange={(e) => set('chargeAmountInr', e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Payment Status</label>
                    <Select value={form.paymentStatus} onChange={(e) => set('paymentStatus', e.target.value as ServiceJobPaymentStatus)}>
                      {PAYMENT_STATUSES.map((p) => (
                        <option key={p.value} value={p.value}>{p.label}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#A1AAB8] mb-1">Job Status</label>
                    <Select value={form.status} onChange={(e) => set('status', e.target.value as ServiceJobStatus)}>
                      {JOB_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Internal Notes</label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder="Any internal remarks..."
                  rows={2}
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-white/8">
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : editingJob ? (
                  'Save Changes'
                ) : (
                  'Create Job'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
