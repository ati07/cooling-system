'use client';

import { useMemo, useState } from 'react';
import { Download, KeyRound, Plus, Search, Trash2, CheckCircle2, Edit3 } from 'lucide-react';
import type {
  BrandRecord,
  CompanyRecord,
  LocalityRecord,
  LocationRecord,
  SearchIntent,
  SeoKeywordRecord,
  SeoPageRecord,
  ServiceRecord,
} from '@/lib/types';
import { Button, Input, Select } from '@/components/ui/primitives';

const INTENT_LABELS: Record<SearchIntent, string> = {
  local_repair: 'Local Repair Intent',
  local_service: 'Local Servicing & Cleaning',
  installation: 'Installation / Uninstallation',
  gas_filling: 'Gas Refilling / Charging',
  brand_service: 'Brand-Specific Intent',
  commercial: 'Commercial HVAC / AMC',
  informational: 'Informational Guide',
};

export function SeoKeywordManager({
  companies,
  effectiveCompanyId,
  keywords,
  pages,
  services,
  brands,
  locations,
  localities,
  onChanged,
}: {
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  keywords: SeoKeywordRecord[];
  pages: SeoPageRecord[];
  services: ServiceRecord[];
  brands: BrandRecord[];
  locations: LocationRecord[];
  localities: LocalityRecord[];
  onChanged: () => void;
}) {
  const targetCompanyId =
    effectiveCompanyId === 'all' ? companies[0]?.id || '' : effectiveCompanyId;

  const scopedPages = pages.filter((p) => p.companyId === targetCompanyId);
  const scopedServices = services.filter((s) => s.companyId === targetCompanyId);
  const scopedBrands = brands.filter((b) => b.companyId === targetCompanyId);
  const scopedLocations = locations.filter((l) => l.companyId === targetCompanyId);
  const scopedLocalities = localities.filter((a) => a.companyId === targetCompanyId);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterIntent, setFilterIntent] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterPageId, setFilterPageId] = useState<string>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [kwText, setKwText] = useState('');
  const [kwType, setKwType] = useState<'primary' | 'secondary' | 'related'>('secondary');
  const [kwIntent, setKwIntent] = useState<SearchIntent>('local_repair');
  const [kwPageId, setKwPageId] = useState<string>(scopedPages[0]?.id || '');
  const [kwServiceId, setKwServiceId] = useState<string>('');
  const [kwLocationId, setKwLocationId] = useState<string>('');
  const [kwLocalityId, setKwLocalityId] = useState<string>('');
  const [kwBrandId, setKwBrandId] = useState<string>('');
  const [kwNotes, setKwNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const pageMap = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);
  const serviceMap = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);
  const locationMap = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations]);
  const localityMap = useMemo(() => new Map(localities.map((a) => [a.id, a])), [localities]);
  const brandMap = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);

  const filteredKeywords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return keywords.filter((k) => {
      if (filterIntent !== 'all' && k.searchIntent !== filterIntent) return false;
      if (filterType !== 'all' && k.keywordType !== filterType) return false;
      if (filterPageId !== 'all' && k.pageId !== filterPageId) return false;
      if (q) {
        const pageSlug = k.pageId ? pageMap.get(k.pageId)?.slug || '' : '';
        const match =
          k.keyword.toLowerCase().includes(q) ||
          pageSlug.toLowerCase().includes(q) ||
          k.notes.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [keywords, filterIntent, filterType, filterPageId, searchQuery, pageMap]);

  function startEdit(kw: SeoKeywordRecord) {
    setEditingId(kw.id);
    setKwText(kw.keyword);
    setKwType(kw.isPrimary ? 'primary' : kw.keywordType);
    setKwIntent(kw.searchIntent);
    setKwPageId(kw.pageId || '');
    setKwServiceId(kw.serviceId || '');
    setKwLocationId(kw.locationId || '');
    setKwLocalityId(kw.localityId || '');
    setKwBrandId(kw.brandId || '');
    setKwNotes(kw.notes || '');
    setErrorMsg('');
    setSavedMsg('');
  }

  function resetForm() {
    setEditingId(null);
    setKwText('');
    setKwType('secondary');
    setKwNotes('');
  }

  async function handleSaveKeyword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_keyword',
        action: editingId ? 'update' : 'create',
        companyId: targetCompanyId,
        payload: {
          ...(editingId ? { id: editingId } : {}),
          keyword: kwText,
          keywordType: kwType,
          isPrimary: kwType === 'primary',
          searchIntent: kwIntent,
          pageId: kwPageId || null,
          serviceId: kwServiceId || null,
          locationId: kwLocationId || null,
          localityId: kwLocalityId || null,
          brandId: kwBrandId || null,
          notes: kwNotes,
        },
      }),
    });

    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || 'Could not save keyword');
      return;
    }

    setSavedMsg(
      editingId
        ? `Updated keyword "${json.item.keyword}"`
        : `Added keyword "${json.item.keyword}"`
    );
    resetForm();
    onChanged();
  }

  async function handleDeleteKeyword(kw: SeoKeywordRecord) {
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_keyword',
        action: 'delete',
        companyId: kw.companyId,
        payload: { id: kw.id },
      }),
    });
    onChanged();
  }

  async function handlePromotePrimary(kw: SeoKeywordRecord) {
    setErrorMsg('');
    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_keyword',
        action: 'update',
        companyId: kw.companyId,
        payload: {
          id: kw.id,
          isPrimary: true,
          keywordType: 'primary',
        },
      }),
    });
    if (res.ok) {
      setSavedMsg(`Set "${kw.keyword}" as primary keyword for its target page.`);
      onChanged();
    }
  }

  const primaryCount = keywords.filter((k) => k.isPrimary).length;
  const secondaryCount = keywords.filter((k) => !k.isPrimary && k.keywordType === 'secondary').length;
  const relatedCount = keywords.filter((k) => !k.isPrimary && k.keywordType === 'related').length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <p className="text-xs text-[#A1AAB8]">Total Tracked Keywords</p>
          <p className="font-mono text-2xl font-bold text-white tabular-nums mt-1">
            {keywords.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <p className="text-xs text-[#A1AAB8]">Primary Keywords (1 per Page)</p>
          <p className="font-mono text-2xl font-bold text-[#22D3EE] tabular-nums mt-1">
            {primaryCount}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <p className="text-xs text-[#A1AAB8]">Secondary Keywords</p>
          <p className="font-mono text-2xl font-bold text-[#3B82F6] tabular-nums mt-1">
            {secondaryCount}
          </p>
        </div>
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-4">
          <p className="text-xs text-[#A1AAB8]">Related Queries</p>
          <p className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">
            {relatedCount}
          </p>
        </div>
      </div>

      {/* Add / Edit Keyword Form */}
      <form
        onSubmit={handleSaveKeyword}
        className="rounded-xl bg-[#171D29] border border-white/10 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <KeyRound className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
            <span>{editingId ? 'Edit Keyword Mapping' : 'Assign SEO Keyword to Target Page'}</span>
          </div>
          <span className="text-[11px] text-[#7D8796]">
            Target keywords guide page optimization — search rankings are verified only in Search Console.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Keyword *</label>
            <Input
              placeholder="e.g. AC repair in Lucknow"
              value={kwText}
              onChange={(e) => setKwText(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Keyword Role *</label>
            <Select
              value={kwType}
              onChange={(e) => setKwType(e.target.value as 'primary' | 'secondary' | 'related')}
            >
              <option value="primary">Primary Keyword (1 per page)</option>
              <option value="secondary">Secondary Keyword</option>
              <option value="related">Related Keyword</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Search Intent *</label>
            <Select
              value={kwIntent}
              onChange={(e) => setKwIntent(e.target.value as SearchIntent)}
            >
              {Object.entries(INTENT_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Target SEO Page</label>
            <Select value={kwPageId} onChange={(e) => setKwPageId(e.target.value)}>
              <option value="">Unassigned / General</option>
              {scopedPages.map((p) => (
                <option key={p.id} value={p.id}>
                  /{p.slug}/
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Target Service</label>
            <Select value={kwServiceId} onChange={(e) => setKwServiceId(e.target.value)}>
              <option value="">Any Service</option>
              {scopedServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Target City</label>
            <Select value={kwLocationId} onChange={(e) => setKwLocationId(e.target.value)}>
              <option value="">All Cities</option>
              {scopedLocations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.city}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Target Locality</label>
            <Select value={kwLocalityId} onChange={(e) => setKwLocalityId(e.target.value)}>
              <option value="">City-Wide</option>
              {scopedLocalities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs text-[#A1AAB8] mb-1">Target Brand</label>
            <Select value={kwBrandId} onChange={(e) => setKwBrandId(e.target.value)}>
              <option value="">Multi-Brand</option>
              {scopedBrands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Input
            placeholder="Optional optimization note (e.g. H1 + first paragraph match)"
            value={kwNotes}
            onChange={(e) => setKwNotes(e.target.value)}
            className="max-w-md"
          />
          <div className="flex items-center gap-2">
            {editingId && (
              <Button type="button" variant="secondary" onClick={resetForm}>
                Cancel Edit
              </Button>
            )}
            <Button type="submit">
              <Plus className="w-4 h-4" aria-hidden="true" />
              {editingId ? 'Save Changes' : 'Add Keyword'}
            </Button>
          </div>
        </div>

        {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
        {savedMsg && (
          <p className="text-xs text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {savedMsg}
          </p>
        )}
      </form>

      {/* Filter + Table */}
      <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <Input
                placeholder="Filter keywords or slugs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 w-56 text-xs"
              />
            </div>
            <Select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-9 w-36 text-xs"
              aria-label="Filter by Keyword Role"
            >
              <option value="all">All Roles</option>
              <option value="primary">Primary Only</option>
              <option value="secondary">Secondary</option>
              <option value="related">Related</option>
            </Select>
            <Select
              value={filterIntent}
              onChange={(e) => setFilterIntent(e.target.value)}
              className="h-9 w-44 text-xs"
              aria-label="Filter by Search Intent"
            >
              <option value="all">All Intents</option>
              {Object.entries(INTENT_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </Select>
            <Select
              value={filterPageId}
              onChange={(e) => setFilterPageId(e.target.value)}
              className="h-9 w-56 text-xs"
              aria-label="Filter by Target Page"
            >
              <option value="all">All Target Pages ({scopedPages.length})</option>
              {scopedPages.map((p) => (
                <option key={p.id} value={p.id}>
                  /{p.slug}/
                </option>
              ))}
            </Select>
          </div>

          <a
            href={`/api/admin/export?type=seo_keywords&format=csv&companyId=${encodeURIComponent(
              effectiveCompanyId
            )}`}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-[#3B82F6]"
          >
            <Download className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            Export Keywords CSV
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
              <tr>
                <th className="py-3 px-4 font-medium">Keyword</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Search Intent</th>
                <th className="py-3 px-4 font-medium">Target Page</th>
                <th className="py-3 px-4 font-medium">Service / City / Brand</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filteredKeywords.map((kw) => {
                const pg = kw.pageId ? pageMap.get(kw.pageId) : undefined;
                const svc = kw.serviceId ? serviceMap.get(kw.serviceId) : undefined;
                const loc = kw.locationId ? locationMap.get(kw.locationId) : undefined;
                const area = kw.localityId ? localityMap.get(kw.localityId) : undefined;
                const br = kw.brandId ? brandMap.get(kw.brandId) : undefined;
                return (
                  <tr key={kw.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-medium text-white">{kw.keyword}</td>
                    <td className="py-2.5 px-4">
                      {kw.isPrimary ? (
                        <span className="font-mono text-[#22D3EE] font-semibold">Primary</span>
                      ) : (
                        <span className="text-[#A1AAB8] capitalize">{kw.keywordType}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-[#CBD5E1]">
                      {INTENT_LABELS[kw.searchIntent] || kw.searchIntent}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#3B82F6]">
                      {pg ? `/${pg.slug}/` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-[#A1AAB8]">
                      {[svc?.name, area?.name || loc?.city, br?.name].filter(Boolean).join(' · ') || 'General'}
                    </td>
                    <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                      {!kw.isPrimary && kw.pageId && (
                        <button
                          type="button"
                          onClick={() => handlePromotePrimary(kw)}
                          className="text-[#22D3EE] hover:underline cursor-pointer"
                        >
                          Make Primary
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Edit keyword ${kw.keyword}`}
                        onClick={() => startEdit(kw)}
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete keyword ${kw.keyword}`}
                        onClick={() => handleDeleteKeyword(kw)}
                        className="inline-flex items-center text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredKeywords.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#7D8796]">
                    No keywords match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
