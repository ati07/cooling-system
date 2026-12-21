'use client';

import { useMemo, useState } from 'react';
import {
  Globe,
  Plus,
  ExternalLink,
  CheckCircle2,
  Edit3,
  Trash2,
  Download,
  Search,
  MapPin,
  ArrowRightLeft,
} from 'lucide-react';
import { generateFlatSeoSlug, inferSearchIntent } from '@/lib/seo-engine';
import type {
  BlogPostRecord,
  BrandRecord,
  CompanyRecord,
  FaqRecord,
  LocalityRecord,
  LocationRecord,
  RedirectRecord,
  SearchIntent,
  SeoPageRecord,
  ServiceRecord,
} from '@/lib/types';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';

const SEARCH_INTENT_OPTIONS: Array<{ value: SearchIntent; label: string }> = [
  { value: 'local_repair', label: 'Local Repair Intent' },
  { value: 'local_service', label: 'Local Servicing & Cleaning' },
  { value: 'installation', label: 'Installation / Uninstallation' },
  { value: 'gas_filling', label: 'Gas Refilling / Charging' },
  { value: 'brand_service', label: 'Brand-Specific Intent' },
  { value: 'commercial', label: 'Commercial HVAC / AMC' },
  { value: 'informational', label: 'Informational Guide' },
];

export function SeoCmsSection({
  tab,
  companies,
  effectiveCompanyId,
  pages,
  redirects,
  services,
  brands,
  locations,
  localities,
  blogPosts,
  faqs,
  onChanged,
}: {
  tab: 'seo' | 'services' | 'brands' | 'locations' | 'blog' | 'faqs';
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  pages: SeoPageRecord[];
  redirects: RedirectRecord[];
  services: ServiceRecord[];
  brands: BrandRecord[];
  locations: LocationRecord[];
  localities: LocalityRecord[];
  blogPosts: BlogPostRecord[];
  faqs: FaqRecord[];
  onChanged: () => void;
}) {
  const targetCompanyId =
    effectiveCompanyId === 'all' ? companies[0]?.id || '' : effectiveCompanyId;
  const activeCompany = companies.find((c) => c.id === targetCompanyId) || companies[0];

  const scopedServices = services.filter((s) => s.companyId === targetCompanyId);
  const scopedBrands = brands.filter((b) => b.companyId === targetCompanyId);
  const scopedLocations = locations.filter((l) => l.companyId === targetCompanyId);
  const scopedLocalities = localities.filter((a) => a.companyId === targetCompanyId);
  const scopedPages = pages.filter((p) => p.companyId === targetCompanyId);
  const scopedRedirects = redirects.filter((r) => r.companyId === targetCompanyId);

  const defaultCitySlug = scopedLocations[0]?.slug || '';

  // SEO URL Generator state
  const [selBrand, setSelBrand] = useState('');
  const [selService, setSelService] = useState(scopedServices[0]?.slug || 'ac-repair');
  const [selCity, setSelCity] = useState(defaultCitySlug);
  const [selLocality, setSelLocality] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [genFocusKeyword, setGenFocusKeyword] = useState('');
  const [genIntent, setGenIntent] = useState<SearchIntent>('local_repair');
  const [seoError, setSeoError] = useState('');
  const [seoSavedMsg, setSeoSavedMsg] = useState('');

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');

  // SEO Page table filter & Editor state
  const [pageSearch, setPageSearch] = useState('');
  const [pageTypeFilter, setPageTypeFilter] = useState('all');
  const [pageCityFilter, setPageCityFilter] = useState('all');
  const [pageRobotFilter, setPageRobotFilter] = useState('all');

  const [editingPage, setEditingPage] = useState<SeoPageRecord | null>(null);
  const [edSlug, setEdSlug] = useState('');
  const [edH1, setEdH1] = useState('');
  const [edTitle, setEdTitle] = useState('');
  const [edSeoTitle, setEdSeoTitle] = useState('');
  const [edMetaDesc, setEdMetaDesc] = useState('');
  const [edCanonical, setEdCanonical] = useState('');
  const [edPrimaryKw, setEdPrimaryKw] = useState('');
  const [edSecondaryKws, setEdSecondaryKws] = useState('');
  const [edRelatedKws, setEdRelatedKws] = useState('');
  const [edIntent, setEdIntent] = useState<SearchIntent>('local_service');
  const [edSummary, setEdSummary] = useState('');
  const [edBody, setEdBody] = useState('');
  const [edStatus, setEdStatus] = useState<'published' | 'draft' | 'unpublished'>('published');
  const [edNoindex, setEdNoindex] = useState(false);

  // Redirect creation
  const [redirFrom, setRedirFrom] = useState('');
  const [redirTo, setRedirTo] = useState('');

  // Cities & Localities CRUD state
  const [newCityName, setNewCityName] = useState('');
  const [newCityState, setNewCityState] = useState('Uttar Pradesh');
  const [newCityPin, setNewCityPin] = useState('226010');
  const [newCityCoverage, setNewCityCoverage] = useState('');
  const [newCityAutoPage, setNewCityAutoPage] = useState(true);

  const [newAreaCityId, setNewAreaCityId] = useState(scopedLocations[0]?.id || '');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaPin, setNewAreaPin] = useState('226010');
  const [newAreaDesc, setNewAreaDesc] = useState('');
  const [newAreaAutoPage, setNewAreaAutoPage] = useState(true);
  const [areaCityFilter, setAreaCityFilter] = useState('all');

  // Services / Brands / Blog / FAQs create state
  const [newItemName, setNewItemName] = useState('');
  const [newItemSub, setNewItemSub] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('499');
  const [newItemAutoPage, setNewItemAutoPage] = useState(true);
  const [newItemCityId, setNewItemCityId] = useState(scopedLocations[0]?.id || '');

  const generatedSlug = useMemo(
    () =>
      generateFlatSeoSlug({
        brandSlug: selBrand || null,
        serviceSlug: selService || 'ac-repair',
        citySlug: selCity || defaultCitySlug,
        localitySlug: selLocality || null,
      }),
    [selBrand, selService, selCity, selLocality]
  );

  const activeSlug = customSlug.trim() || generatedSlug;

  const selectedCityObj = scopedLocations.find((l) => l.slug === selCity);
  const cityLocalities = selectedCityObj
    ? scopedLocalities.filter((a) => a.locationId === selectedCityObj.id)
    : scopedLocalities;

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return pages.filter((p) => {
      if (p.companyId !== targetCompanyId) return false;
      if (pageTypeFilter !== 'all' && p.pageType !== pageTypeFilter) return false;
      if (pageCityFilter !== 'all' && p.locationId !== pageCityFilter) return false;
      if (pageRobotFilter === 'index' && (p.noindex || p.status !== 'published')) return false;
      if (pageRobotFilter === 'noindex' && !p.noindex) return false;
      if (pageRobotFilter === 'draft' && p.status === 'published') return false;
      if (q) {
        const hit =
          p.slug.toLowerCase().includes(q) ||
          p.h1.toLowerCase().includes(q) ||
          p.seoTitle.toLowerCase().includes(q) ||
          p.focusKeyword.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [pages, targetCompanyId, pageSearch, pageTypeFilter, pageCityFilter, pageRobotFilter]);

  function openPageEditor(p: SeoPageRecord) {
    setEditingPage(p);
    setEdSlug(p.slug);
    setEdH1(p.h1);
    setEdTitle(p.title);
    setEdSeoTitle(p.seoTitle);
    setEdMetaDesc(p.metaDescription);
    setEdCanonical(p.canonicalUrl || `/${p.slug}/`);
    setEdPrimaryKw(p.focusKeyword || '');
    setEdSecondaryKws((p.secondaryKeywords || []).join(', '));
    setEdRelatedKws((p.relatedKeywords || []).join(', '));
    setEdIntent(p.searchIntent || 'local_service');
    setEdSummary(p.summary);
    setEdBody(p.bodyMarkdown);
    setEdStatus(p.status);
    setEdNoindex(p.noindex);
    setSeoError('');
    setSeoSavedMsg('');
  }

  async function handleSaveEditedPage(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPage) return;
    setSeoError('');
    setSeoSavedMsg('');

    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_page',
        action: 'update',
        companyId: editingPage.companyId,
        payload: {
          id: editingPage.id,
          slug: edSlug,
          h1: edH1,
          title: edTitle,
          seoTitle: edSeoTitle,
          metaDescription: edMetaDesc,
          canonicalUrl: edCanonical,
          focusKeyword: edPrimaryKw,
          secondaryKeywords: edSecondaryKws.split(',').map((s) => s.trim()).filter(Boolean),
          relatedKeywords: edRelatedKws.split(',').map((s) => s.trim()).filter(Boolean),
          searchIntent: edIntent,
          summary: edSummary,
          bodyMarkdown: edBody,
          status: edStatus,
          noindex: edNoindex,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setSeoError(data.error || 'Could not update SEO page');
      return;
    }

    setSeoSavedMsg(`Saved changes to /${data.item.slug}/ (rev ${data.item.revisionNumber})`);
    setEditingPage(null);
    onChanged();
  }

  async function handlePublishSeoPage(e: React.FormEvent) {
    e.preventDefault();
    setSeoError('');
    setSeoSavedMsg('');

    const svcObj = scopedServices.find((s) => s.slug === selService);
    const brandObj = scopedBrands.find((b) => b.slug === selBrand);
    const locObj = scopedLocations.find((l) => l.slug === selCity);
    const areaObj = scopedLocalities.find((a) => a.slug === selLocality);

    const h1Text =
      pageTitle.trim() ||
      `${brandObj ? `${brandObj.name} ` : ''}${svcObj?.name || 'AC Service'} Service Center in ${
        areaObj ? `${areaObj.name}, ` : ''
      }${locObj?.city || selCity}`;

    const inferredIntent =
      genIntent ||
      inferSearchIntent({
        serviceSlug: selService,
        brandSlug: selBrand || null,
      });

    const primaryKw =
      genFocusKeyword.trim() ||
      `${brandObj ? `${brandObj.name} ` : ''}${svcObj?.name || 'AC repair'} in ${
        areaObj ? `${areaObj.name} ` : ''
      }${locObj?.city || selCity}`;

    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_page',
        action: 'create',
        companyId: targetCompanyId,
        payload: {
          slug: activeSlug,
          pageType: selBrand
            ? 'brand_service_city'
            : selLocality
            ? 'locality_service'
            : 'city_service',
          title: h1Text,
          h1: h1Text,
          brandId: brandObj?.id || null,
          serviceId: svcObj?.id || null,
          locationId: locObj?.id || null,
          localityId: areaObj?.id || null,
          focusKeyword: primaryKw,
          secondaryKeywords: [`${svcObj?.name || 'AC service'} near me`],
          searchIntent: inferredIntent,
          status: 'published',
          noindex: false,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setSeoError(data.error || 'Could not create SEO page');
      return;
    }
    setSeoSavedMsg(`Published /${data.item.slug}/`);
    setCustomSlug('');
    setPageTitle('');
    setGenFocusKeyword('');
    onChanged();
  }

  async function togglePageStatus(page: SeoPageRecord) {
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_page',
        action: 'update',
        companyId: page.companyId,
        payload: {
          id: page.id,
          status: page.status === 'published' ? 'unpublished' : 'published',
        },
      }),
    });
    onChanged();
  }

  async function togglePageIndex(page: SeoPageRecord) {
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_page',
        action: 'update',
        companyId: page.companyId,
        payload: { id: page.id, noindex: !page.noindex },
      }),
    });
    onChanged();
  }

  async function deletePage(page: SeoPageRecord) {
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'seo_page',
        action: 'delete',
        companyId: page.companyId,
        payload: { id: page.id },
      }),
    });
    if (editingPage?.id === page.id) setEditingPage(null);
    onChanged();
  }

  async function handleCreateRedirect(e: React.FormEvent) {
    e.preventDefault();
    setSeoError('');
    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'redirect',
        action: 'create',
        companyId: targetCompanyId,
        payload: { fromSlug: redirFrom, toSlug: redirTo, statusCode: 301 },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSeoError(data.error || 'Could not add redirect');
      return;
    }
    setRedirFrom('');
    setRedirTo('');
    setSeoSavedMsg(`Added 301 redirect: /${data.item.fromSlug}/ -> /${data.item.toSlug}/`);
    onChanged();
  }

  async function handleDeleteRedirect(id: string) {
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'redirect',
        action: 'delete',
        companyId: targetCompanyId,
        payload: { id },
      }),
    });
    onChanged();
  }

  async function handleAddCity(e: React.FormEvent) {
    e.preventDefault();
    if (!newCityName.trim()) return;
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'location',
        action: 'create',
        companyId: targetCompanyId,
        payload: {
          city: newCityName.trim(),
          state: newCityState.trim() || 'India',
          pinCode: newCityPin.trim() || '226010',
          serviceCoverage: newCityCoverage.trim() || newCityName.trim(),
          autoGeneratePage: newCityAutoPage,
        },
      }),
    });
    setNewCityName('');
    setNewCityCoverage('');
    onChanged();
  }

  async function handleAddLocality(e: React.FormEvent) {
    e.preventDefault();
    const locId = newAreaCityId || scopedLocations[0]?.id;
    if (!newAreaName.trim() || !locId) return;
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'locality',
        action: 'create',
        companyId: targetCompanyId,
        payload: {
          locationId: locId,
          name: newAreaName.trim(),
          pinCode: newAreaPin.trim() || '226010',
          description: newAreaDesc.trim(),
          autoGeneratePage: newAreaAutoPage,
        },
      }),
    });
    setNewAreaName('');
    setNewAreaDesc('');
    onChanged();
  }

  async function createCmsItem(entity: 'brand' | 'service' | 'faq' | 'blog_post') {
    if (!newItemName.trim()) return;
    const locId = newItemCityId || scopedLocations[0]?.id || '';
    const payload: Record<string, unknown> =
      entity === 'faq'
        ? { question: newItemName, answer: newItemSub || 'Contact dispatch for inspection details.' }
        : entity === 'blog_post'
        ? {
            title: newItemName,
            excerpt: newItemSub || 'Practical HVAC engineering guide.',
            contentMarkdown: `## ${newItemName}\n\n${newItemSub || 'Technical overview and checklist.'}`,
          }
        : entity === 'service'
        ? {
            name: newItemName,
            shortDescription: newItemSub || `${newItemName} support`,
            startingPriceInr: newItemPrice ? Number(newItemPrice) : null,
            autoGeneratePage: newItemAutoPage,
            locationId: locId,
          }
        : {
            name: newItemName,
            description: newItemSub || `Multi-brand repair & servicing for ${newItemName} ACs.`,
            autoGeneratePage: newItemAutoPage,
            locationId: locId,
          };

    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity, action: 'create', companyId: targetCompanyId, payload }),
    });
    setNewItemName('');
    setNewItemSub('');
    onChanged();
  }

  if (tab === 'seo') {
    const serpHost = activeCompany?.domains[0] || 'airzento.in';
    const serpPath = (edCanonical || `/${edSlug}/`).replace(/^https?:\/\/[^/]+/, '');

    return (
      <div className="space-y-6">
        {/* Dynamic Flat SEO URL Generator */}
        <form
          onSubmit={handlePublishSeoPage}
          className="rounded-xl bg-[#171D29] border border-white/10 p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Globe className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>Dynamic Flat SEO URL Generator</span>
            </div>
            <span className="text-[11px] text-[#7D8796]">
              Generates unique, non-thin service/brand/locality pages with structured JSON-LD &amp; canonical URLs
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">AC Brand (Optional)</label>
              <Select
                value={selBrand}
                onChange={(e) => {
                  setSelBrand(e.target.value);
                  setGenIntent(inferSearchIntent({ serviceSlug: selService, brandSlug: e.target.value || null }));
                }}
              >
                <option value="">All Brands (Generic City Page)</option>
                {scopedBrands.map((b) => (
                  <option key={b.id} value={b.slug}>{b.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Service *</label>
              <Select
                value={selService}
                onChange={(e) => {
                  setSelService(e.target.value);
                  setGenIntent(inferSearchIntent({ serviceSlug: e.target.value, brandSlug: selBrand || null }));
                }}
              >
                {scopedServices.map((s) => (
                  <option key={s.id} value={s.slug}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">City *</label>
              <Select
                value={selCity}
                onChange={(e) => {
                  setSelCity(e.target.value);
                  setSelLocality('');
                }}
              >
                {scopedLocations.map((l) => (
                  <option key={l.id} value={l.slug}>{l.city}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Locality (Optional)</label>
              <Select value={selLocality} onChange={(e) => setSelLocality(e.target.value)}>
                <option value="">City-Wide</option>
                {cityLocalities.map((a) => (
                  <option key={a.id} value={a.slug}>{a.name} ({a.pinCode})</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Editable Flat URL Slug</label>
              <Input
                value={customSlug || generatedSlug}
                onChange={(e) => setCustomSlug(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Page H1 Headline (Optional)</label>
              <Input
                placeholder="Auto-generated if blank"
                value={pageTitle}
                onChange={(e) => setPageTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Primary Target Keyword</label>
              <Input
                placeholder="e.g. AC repair in Gomti Nagar Lucknow"
                value={genFocusKeyword}
                onChange={(e) => setGenFocusKeyword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">Search Intent</label>
              <Select
                value={genIntent}
                onChange={(e) => setGenIntent(e.target.value as SearchIntent)}
              >
                {SEARCH_INTENT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="font-mono text-xs text-[#22D3EE]">
              Canonical URL Preview: /{activeSlug}/
            </p>
            <Button type="submit">
              <Plus className="w-4 h-4" aria-hidden="true" /> Publish SEO Page
            </Button>
          </div>
          {seoError && <p className="text-xs text-red-400">{seoError}</p>}
          {seoSavedMsg && (
            <p className="text-xs text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {seoSavedMsg}
            </p>
          )}
        </form>

        {/* Inline SEO Page Metadata & SERP Preview Editor */}
        {editingPage && (
          <form
            onSubmit={handleSaveEditedPage}
            className="rounded-xl bg-[#121722] border border-[#3B82F6]/40 p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Edit SEO Metadata &amp; Content: <span className="font-mono text-[#22D3EE]">/{editingPage.slug}/</span>
                </h3>
                <p className="text-[11px] text-[#7D8796]">
                  Revision #{editingPage.revisionNumber} · Changing the slug automatically creates a 301 redirect from the old URL
                </p>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={() => setEditingPage(null)}>
                Close Editor
              </Button>
            </div>

            {/* Live Google SERP Preview */}
            <div className="rounded-lg bg-[#090B10] border border-white/10 p-4 space-y-1">
              <p className="text-[10px] font-mono text-[#7D8796] uppercase tracking-wider">
                Live Google SERP Preview
              </p>
              <p className="text-xs text-[#A1AAB8] font-mono truncate">
                https://{serpHost}{serpPath}
              </p>
              <p className="text-base font-medium text-[#8AB4F8] truncate">
                {edSeoTitle || edTitle || 'Untitled Page'}
              </p>
              <p className="text-xs text-[#CBD5E1] line-clamp-2">
                {edMetaDesc || edSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Flat URL Slug *</label>
                <Input value={edSlug} onChange={(e) => setEdSlug(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Canonical URL *</label>
                <Input value={edCanonical} onChange={(e) => setEdCanonical(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Search Intent</label>
                <Select value={edIntent} onChange={(e) => setEdIntent(e.target.value as SearchIntent)}>
                  {SEARCH_INTENT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">H1 Heading *</label>
                <Input value={edH1} onChange={(e) => setEdH1(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">
                  SEO Page Title ({edSeoTitle.length}/60 chars) *
                </label>
                <Input value={edSeoTitle} onChange={(e) => setEdSeoTitle(e.target.value)} required />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A1AAB8] mb-1">
                Meta Description ({edMetaDesc.length}/160 chars) *
              </label>
              <Textarea rows={2} value={edMetaDesc} onChange={(e) => setEdMetaDesc(e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Primary Keyword (1 per page)</label>
                <Input value={edPrimaryKw} onChange={(e) => setEdPrimaryKw(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Secondary Keywords (comma-separated)</label>
                <Input value={edSecondaryKws} onChange={(e) => setEdSecondaryKws(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Related Keywords (comma-separated)</label>
                <Input value={edRelatedKws} onChange={(e) => setEdRelatedKws(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Hero Summary</label>
                <Textarea rows={3} value={edSummary} onChange={(e) => setEdSummary(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-[#A1AAB8] mb-1">Body Content (Markdown)</label>
                <Textarea rows={3} value={edBody} onChange={(e) => setEdBody(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 text-[#CBD5E1]">
                  <span>Status:</span>
                  <Select
                    value={edStatus}
                    onChange={(e) => setEdStatus(e.target.value as 'published' | 'draft' | 'unpublished')}
                    className="h-8 w-32 text-xs"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="unpublished">Unpublished</option>
                  </Select>
                </label>
                <label className="inline-flex items-center gap-2 text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={edNoindex}
                    onChange={(e) => setEdNoindex(e.target.checked)}
                    className="rounded border-white/20"
                  />
                  <span>Set noindex, follow</span>
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" onClick={() => setEditingPage(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save SEO Metadata</Button>
              </div>
            </div>
          </form>
        )}

        {/* Filterable SEO Pages Table */}
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              SEO Landing Pages ({filteredPages.length} / {scopedPages.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/api/admin/export?type=seo_pages&format=csv&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#121722] border border-white/10 text-xs text-white hover:border-[#3B82F6]"
              >
                <Download className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" /> Export SEO Pages CSV
              </a>
              <a
                href={`/api/admin/export?type=seo_keywords&format=csv&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#121722] border border-white/10 text-xs text-white hover:border-emerald-400"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Export Keywords CSV
              </a>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-white/6 bg-[#121722]/60 flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <Input
                placeholder="Search URL, H1, or keyword..."
                value={pageSearch}
                onChange={(e) => setPageSearch(e.target.value)}
                className="pl-8 h-8 w-56 text-xs"
              />
            </div>
            <Select
              value={pageTypeFilter}
              onChange={(e) => setPageTypeFilter(e.target.value)}
              className="h-8 w-44 text-xs"
              aria-label="Filter by Page Type"
            >
              <option value="all">All Page Types</option>
              <option value="city_service">Main Service Pages</option>
              <option value="brand_service_city">Brand Service Pages</option>
              <option value="locality_service">Locality Pages</option>
            </Select>
            <Select
              value={pageCityFilter}
              onChange={(e) => setPageCityFilter(e.target.value)}
              className="h-8 w-40 text-xs"
              aria-label="Filter by City"
            >
              <option value="all">All Cities</option>
              {scopedLocations.map((l) => (
                <option key={l.id} value={l.id}>{l.city}</option>
              ))}
            </Select>
            <Select
              value={pageRobotFilter}
              onChange={(e) => setPageRobotFilter(e.target.value)}
              className="h-8 w-40 text-xs"
              aria-label="Filter by Indexing"
            >
              <option value="all">All Indexing States</option>
              <option value="index">Indexed Only</option>
              <option value="noindex">Noindex Only</option>
              <option value="draft">Draft / Unpublished</option>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#121722] text-[#A1AAB8] border-b border-white/8">
                <tr>
                  <th className="py-3 px-4 font-medium">Flat URL</th>
                  <th className="py-3 px-4 font-medium">H1 / Title</th>
                  <th className="py-3 px-4 font-medium">Primary Keyword</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Robots</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredPages.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-mono text-[#22D3EE]">/{p.slug}/</td>
                    <td className="py-2.5 px-4 text-white max-w-xs truncate">{p.h1}</td>
                    <td className="py-2.5 px-4 text-[#CBD5E1] max-w-[200px] truncate">
                      {p.focusKeyword || <span className="text-[#7D8796]">Unset</span>}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => togglePageStatus(p)}
                        className={`cursor-pointer font-medium ${
                          p.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {p.status}
                      </button>
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => togglePageIndex(p)}
                        className={`cursor-pointer ${
                          p.noindex ? 'text-amber-400' : 'text-[#A1AAB8] hover:text-white'
                        }`}
                      >
                        {p.noindex ? 'noindex' : 'index, follow'}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right space-x-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openPageEditor(p)}
                        className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" aria-hidden="true" /> Edit SEO
                      </button>
                      <a
                        href={`/${p.slug}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline"
                      >
                        Open <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        aria-label={`Delete page ${p.slug}`}
                        onClick={() => deletePage(p)}
                        className="inline-flex items-center text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 301 Redirects Manager */}
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
              <span>301 URL Redirects ({scopedRedirects.length})</span>
            </h3>
          </div>
          <form onSubmit={handleCreateRedirect} className="flex flex-wrap items-center gap-2.5">
            <Input
              placeholder="From slug (e.g. ac-deep-cleaning-service-center-lucknow)"
              value={redirFrom}
              onChange={(e) => setRedirFrom(e.target.value)}
              className="flex-1 min-w-[240px] h-9 text-xs font-mono"
              required
            />
            <Input
              placeholder="To slug (e.g. ac-cleaning-service-center-lucknow)"
              value={redirTo}
              onChange={(e) => setRedirTo(e.target.value)}
              className="flex-1 min-w-[240px] h-9 text-xs font-mono"
              required
            />
            <Button type="submit" size="sm">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add 301 Redirect
            </Button>
          </form>
          {scopedRedirects.length > 0 && (
            <div className="divide-y divide-white/6 text-xs">
              {scopedRedirects.map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="font-mono">
                    <span className="text-[#A1AAB8]">/{r.fromSlug}/</span>
                    <span className="text-[#7D8796] mx-2">→ {r.statusCode} →</span>
                    <span className="text-[#22D3EE]">/{r.toSlug}/</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteRedirect(r.id)}
                    aria-label={`Delete redirect ${r.fromSlug}`}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'locations') {
    const cityLookup = new Map(scopedLocations.map((l) => [l.id, l.city]));
    const displayedLocalities = scopedLocalities.filter(
      (a) => areaCityFilter === 'all' || a.locationId === areaCityFilter
    );

    return (
      <div className="space-y-6">
        {/* Add City & Add Locality */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleAddCity} className="rounded-xl bg-[#171D29] border border-white/10 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" /> Add Service City
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Input
                placeholder="City Name (e.g. Lucknow) *"
                value={newCityName}
                onChange={(e) => setNewCityName(e.target.value)}
                required
              />
              <Input
                placeholder="State *"
                value={newCityState}
                onChange={(e) => setNewCityState(e.target.value)}
                required
              />
              <Input
                placeholder="Primary PIN Code"
                value={newCityPin}
                onChange={(e) => setNewCityPin(e.target.value)}
              />
            </div>
            <Input
              placeholder="Service coverage neighborhoods (comma-separated)"
              value={newCityCoverage}
              onChange={(e) => setNewCityCoverage(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCityAutoPage}
                  onChange={(e) => setNewCityAutoPage(e.target.checked)}
                />
                <span>Auto-generate /ac-repair-service-center-&lt;city&gt;/ page</span>
              </label>
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add City
              </Button>
            </div>
          </form>

          <form onSubmit={handleAddLocality} className="rounded-xl bg-[#171D29] border border-white/10 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" aria-hidden="true" /> Add Served Locality
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Select
                value={newAreaCityId || scopedLocations[0]?.id || ''}
                onChange={(e) => setNewAreaCityId(e.target.value)}
              >
                {scopedLocations.map((l) => (
                  <option key={l.id} value={l.id}>{l.city}</option>
                ))}
              </Select>
              <Input
                placeholder="Locality Name (e.g. Chinhat) *"
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                required
              />
              <Input
                placeholder="PIN Code *"
                value={newAreaPin}
                onChange={(e) => setNewAreaPin(e.target.value)}
                required
              />
            </div>
            <Input
              placeholder="Local dispatch notes (landmarks, response time)"
              value={newAreaDesc}
              onChange={(e) => setNewAreaDesc(e.target.value)}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAreaAutoPage}
                  onChange={(e) => setNewAreaAutoPage(e.target.checked)}
                />
                <span>Auto-generate /ac-repair-service-center-&lt;locality&gt;-&lt;city&gt;/</span>
              </label>
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add Locality
              </Button>
            </div>
          </form>
        </div>

        {/* Cities Table */}
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/8">
            <h3 className="text-sm font-semibold text-white">Configured Service Cities ({scopedLocations.length})</h3>
          </div>
          <div className="divide-y divide-white/6">
            {scopedLocations.map((loc) => (
              <div key={loc.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-white">
                    {loc.city}, {loc.state} <span className="font-mono text-[#7D8796]">· PIN {loc.pinCode}</span>
                  </p>
                  <p className="text-[#A1AAB8] mt-0.5 line-clamp-1">{loc.serviceCoverage}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/cms', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          entity: 'location',
                          action: 'update',
                          companyId: loc.companyId,
                          payload: { id: loc.id, isServiceAvailable: !loc.isServiceAvailable },
                        }),
                      });
                      onChanged();
                    }}
                    className={`cursor-pointer font-medium ${
                      loc.isServiceAvailable ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {loc.isServiceAvailable ? 'Active Coverage' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete city ${loc.city}`}
                    onClick={async () => {
                      await fetch('/api/admin/cms', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          entity: 'location',
                          action: 'delete',
                          companyId: loc.companyId,
                          payload: { id: loc.id },
                        }),
                      });
                      onChanged();
                    }}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Localities Table */}
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              Served Localities ({displayedLocalities.length})
            </h3>
            <Select
              value={areaCityFilter}
              onChange={(e) => setAreaCityFilter(e.target.value)}
              className="h-8 w-44 text-xs"
              aria-label="Filter Localities by City"
            >
              <option value="all">All Cities ({scopedLocalities.length})</option>
              {scopedLocations.map((l) => (
                <option key={l.id} value={l.id}>{l.city}</option>
              ))}
            </Select>
          </div>
          <div className="divide-y divide-white/6">
            {displayedLocalities.map((area) => {
              const cityName = cityLookup.get(area.locationId) || '';
              const locSlug = scopedLocations.find((l) => l.id === area.locationId)?.slug || defaultCitySlug;
              const expectedPageSlug = generateFlatSeoSlug({
                serviceSlug: 'ac-repair',
                citySlug: locSlug,
                localitySlug: area.slug,
              });
              const hasPage = scopedPages.some((p) => p.slug === expectedPageSlug);
              return (
                <div key={area.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-white">
                      {area.name}, {cityName}{' '}
                      <span className="font-mono text-[#7D8796]">({area.pinCode})</span>
                    </p>
                    <p className="text-[#A1AAB8] mt-0.5 line-clamp-1">
                      {hasPage ? `SEO page live: /${expectedPageSlug}/` : area.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {hasPage && (
                      <a
                        href={`/${expectedPageSlug}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#22D3EE] hover:underline inline-flex items-center gap-1"
                      >
                        View Page <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/cms', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            entity: 'locality',
                            action: 'update',
                            companyId: area.companyId,
                            payload: { id: area.id, isPublished: !area.isPublished },
                          }),
                        });
                        onChanged();
                      }}
                      className={`cursor-pointer font-medium ${
                        area.isPublished ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {area.isPublished ? 'Published' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete locality ${area.name}`}
                      onClick={async () => {
                        await fetch('/api/admin/cms', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            entity: 'locality',
                            action: 'delete',
                            companyId: area.companyId,
                            payload: { id: area.id },
                          }),
                        });
                        onChanged();
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Services, Brands, Blog, FAQs
  const isSvcOrBrand = tab === 'services' || tab === 'brands';

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
        <h3 className="text-sm font-semibold text-white capitalize">Add {tab.replace('_', ' ')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            placeholder={tab === 'faqs' ? 'Question *' : 'Name / Title *'}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
          />
          <Textarea
            rows={1}
            placeholder="Description / Answer"
            value={newItemSub}
            onChange={(e) => setNewItemSub(e.target.value)}
            className="md:col-span-2"
          />
        </div>
        {isSvcOrBrand && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#CBD5E1]">
            {tab === 'services' && (
              <label className="inline-flex items-center gap-2">
                <span>Starting INR ₹</span>
                <Input
                  type="number"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="h-8 w-24 text-xs"
                />
              </label>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newItemAutoPage}
                onChange={(e) => setNewItemAutoPage(e.target.checked)}
              />
              <span>Auto-generate city SEO page in</span>
            </label>
            <Select
              value={newItemCityId || scopedLocations[0]?.id || ''}
              onChange={(e) => setNewItemCityId(e.target.value)}
              className="h-8 w-40 text-xs"
            >
              {scopedLocations.map((l) => (
                <option key={l.id} value={l.id}>{l.city}</option>
              ))}
            </Select>
          </div>
        )}
        <Button
          type="button"
          size="sm"
          onClick={() =>
            createCmsItem(
              tab === 'services'
                ? 'service'
                : tab === 'brands'
                ? 'brand'
                : tab === 'blog'
                ? 'blog_post'
                : 'faq'
            )
          }
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add Item
        </Button>
      </div>

      <div className="rounded-xl bg-[#171D29] border border-white/8 divide-y divide-white/6">
        {tab === 'services' &&
          scopedServices.map((s) => (
            <div key={s.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="text-sm font-medium text-white">{s.name}</p>
                <p className="text-[#A1AAB8] mt-0.5 flex items-center gap-2 flex-wrap">
                  <span>/{s.slug}/</span>
                  <span>·</span>
                  {editingPriceId === s.id ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="text-[#A1AAB8]">₹</span>
                      <Input
                        type="number"
                        value={editingPriceVal}
                        onChange={(e) => setEditingPriceVal(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter') {
                            await fetch('/api/admin/cms', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                entity: 'service',
                                action: 'update',
                                companyId: s.companyId,
                                payload: { id: s.id, startingPriceInr: editingPriceVal ? Number(editingPriceVal) : null },
                              }),
                            });
                            setEditingPriceId(null);
                            onChanged();
                          }
                          if (e.key === 'Escape') setEditingPriceId(null);
                        }}
                        autoFocus
                        className="h-6 w-20 text-xs py-0"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch('/api/admin/cms', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              entity: 'service',
                              action: 'update',
                              companyId: s.companyId,
                              payload: { id: s.id, startingPriceInr: editingPriceVal ? Number(editingPriceVal) : null },
                            }),
                          });
                          setEditingPriceId(null);
                          onChanged();
                        }}
                        className="text-emerald-400 hover:text-emerald-300 text-xs cursor-pointer"
                      >Save</button>
                      <button type="button" onClick={() => setEditingPriceId(null)} className="text-[#7D8796] hover:text-white text-xs cursor-pointer">Cancel</button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setEditingPriceId(s.id); setEditingPriceVal(s.startingPriceInr ? String(s.startingPriceInr) : ''); }}
                      className="text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      {s.startingPriceInr ? `₹${s.startingPriceInr}` : 'Set price'}
                    </button>
                  )}
                  <span>·</span>
                  <span>{s.estimatedDuration}</span>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'service',
                        action: 'update',
                        companyId: s.companyId,
                        payload: { id: s.id, isPublished: !s.isPublished },
                      }),
                    });
                    onChanged();
                  }}
                  className={`cursor-pointer font-medium ${s.isPublished ? 'text-emerald-400' : 'text-amber-400'}`}
                >
                  {s.isPublished ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  aria-label={`Delete service ${s.name}`}
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'service',
                        action: 'delete',
                        companyId: s.companyId,
                        payload: { id: s.id },
                      }),
                    });
                    onChanged();
                  }}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}

        {tab === 'brands' &&
          scopedBrands.map((b) => (
            <div key={b.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="text-sm font-medium text-white">{b.name}</p>
                <p className="text-[#A1AAB8] mt-0.5">
                  /{b.slug}-ac-repair-service-center-{defaultCitySlug}/ ·{' '}
                  {b.officialAuthorized ? 'Authorized Service Partner' : 'Independent Multi-Brand Specialist'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'brand',
                        action: 'update',
                        companyId: b.companyId,
                        payload: { id: b.id, isPublished: !b.isPublished },
                      }),
                    });
                    onChanged();
                  }}
                  className={`cursor-pointer font-medium ${b.isPublished ? 'text-emerald-400' : 'text-amber-400'}`}
                >
                  {b.isPublished ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  aria-label={`Delete brand ${b.name}`}
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'brand',
                        action: 'delete',
                        companyId: b.companyId,
                        payload: { id: b.id },
                      }),
                    });
                    onChanged();
                  }}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}

        {tab === 'blog' &&
          blogPosts
            .filter((bp) => bp.companyId === targetCompanyId)
            .map((bp) => (
              <div key={bp.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="text-sm font-medium text-white">{bp.title}</p>
                  <p className="text-[#A1AAB8] mt-0.5">
                    /blog/{bp.slug} · {bp.category} · {bp.readingMinutes} min
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'blog_post',
                        action: 'update',
                        companyId: bp.companyId,
                        payload: {
                          id: bp.id,
                          status: bp.status === 'published' ? 'unpublished' : 'published',
                        },
                      }),
                    });
                    onChanged();
                  }}
                  className={`cursor-pointer font-medium ${bp.status === 'published' ? 'text-emerald-400' : 'text-amber-400'}`}
                >
                  {bp.status}
                </button>
              </div>
            ))}

        {tab === 'faqs' &&
          faqs
            .filter((f) => f.companyId === targetCompanyId)
            .map((f) => (
              <div key={f.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="max-w-3xl">
                  <p className="text-sm font-medium text-white">{f.question}</p>
                  <p className="text-[#A1AAB8] mt-0.5 line-clamp-1">{f.answer}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete FAQ`}
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        entity: 'faq',
                        action: 'delete',
                        companyId: f.companyId,
                        payload: { id: f.id },
                      }),
                    });
                    onChanged();
                  }}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
      </div>
    </div>
  );
}
