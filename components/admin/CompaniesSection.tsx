'use client';

import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import type { CompanyRecord } from '@/lib/types';
import { Button, Input, Textarea } from '@/components/ui/primitives';

export function CompaniesSection({
  companies,
  isSuperAdmin,
  onChanged,
}: {
  companies: CompanyRecord[];
  isSuperAdmin: boolean;
  onChanged: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<CompanyRecord | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    primaryPhone: '',
    whatsappNumber: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    domains: '',
  });

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          domains: form.domains
            .split(',')
            .map((d) => d.trim())
            .filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create company');
        return;
      }
      setShowAdd(false);
      setForm({
        name: '',
        slug: '',
        tagline: '',
        description: '',
        primaryPhone: '',
        whatsappNumber: '',
        email: '',
        address: '',
        city: '',
        state: '',
        pinCode: '',
        domains: '',
      });
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(company: CompanyRecord) {
    await fetch(`/api/admin/companies/${company.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !company.isActive }),
    });
    onChanged();
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await fetch(`/api/admin/companies/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      setEditing(null);
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Multi-Company Tenants</h2>
          <p className="text-xs text-[#A1AAB8]">
            Each company maintains isolated branding, phone/WhatsApp contacts, domains, SEO pages, leads, and analytics.
          </p>
        </div>
        {isSuperAdmin && (
          <Button type="button" onClick={() => setShowAdd((p) => !p)}>
            <Plus className="w-4 h-4" aria-hidden="true" /> Add Company
          </Button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreateCompany}
          className="rounded-xl bg-[#171D29] border border-[#3B82F6]/40 p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">Create New AC Service Company</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              placeholder="Company Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              placeholder="Slug (e.g. zenith-hvac) *"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
            <Input
              placeholder="Primary Phone *"
              value={form.primaryPhone}
              onChange={(e) => setForm({ ...form, primaryPhone: e.target.value })}
              required
            />
            <Input
              placeholder="WhatsApp Number (91XXXXXXXXXX) *"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              required
            />
            <Input
              type="email"
              placeholder="Business Email *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <Input
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
            <Input
              placeholder="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
            <Input
              placeholder="PIN Code *"
              value={form.pinCode}
              onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
              required
            />
            <Input
              placeholder="Domains (comma separated)"
              value={form.domains}
              onChange={(e) => setForm({ ...form, domains: e.target.value })}
            />
          </div>
          <Input
            placeholder="Street Address *"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
          <Textarea
            rows={2}
            placeholder="Business description (min 10 chars) *"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Creating...' : 'Create Company'}
            </Button>
          </div>
        </form>
      )}

      {editing && (
        <form
          onSubmit={saveEdit}
          className="rounded-xl bg-[#121722] border border-[#22D3EE]/40 p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">Edit Settings: {editing.name}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Company Name"
            />
            <Input
              value={editing.primaryPhone}
              onChange={(e) => setEditing({ ...editing, primaryPhone: e.target.value })}
              placeholder="Primary Phone"
            />
            <Input
              value={editing.whatsappNumber}
              onChange={(e) => setEditing({ ...editing, whatsappNumber: e.target.value })}
              placeholder="WhatsApp Number"
            />
            <Input
              value={editing.email}
              onChange={(e) => setEditing({ ...editing, email: e.target.value })}
              placeholder="Email"
            />
            <Input
              value={editing.operatingHours}
              onChange={(e) => setEditing({ ...editing, operatingHours: e.target.value })}
              placeholder="Operating Hours"
            />
            <Input
              value={editing.gstNumber}
              onChange={(e) => setEditing({ ...editing, gstNumber: e.target.value })}
              placeholder="GST Number"
            />
          </div>
          <Textarea
            rows={2}
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              Save Settings
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((c) => (
          <div
            key={c.id}
            className="rounded-xl bg-[#171D29] border border-white/8 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-white">{c.name}</h3>
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    c.isActive ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-[#A1AAB8]">{c.city}, {c.state} · {c.pinCode}</p>
              <p className="font-mono text-xs text-white tabular-nums">{c.primaryPhone}</p>
              <p className="text-xs text-[#7D8796]">{c.email}</p>
              <p className="text-[11px] text-[#7D8796]">
                Domains: {c.domains.length > 0 ? c.domains.join(', ') : 'Default preview'}
              </p>
            </div>
            <div className="pt-3 border-t border-white/8 flex items-center justify-between gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(c)}>
                Settings
              </Button>
              {isSuperAdmin && (
                <Button type="button" size="sm" variant="ghost" onClick={() => toggleActive(c)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
