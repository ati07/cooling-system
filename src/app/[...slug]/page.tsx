import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import Markdown from 'react-markdown';
import { CheckCircle2, ChevronRight, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import {
  buildCanonicalUrl,
  buildPageJsonLd,
  normalizeSlug,
  resolveCanonicalUrl,
} from '@/lib/seo-engine';
import { PublicShell } from '@/components/public/PublicShell';
import { HeroCtaRow } from '@/components/public/TrackedCta';
import { BookingForm } from '@/components/public/BookingForm';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 3600;

const SERVICE_ALIAS_MAP: Record<string, string> = {
  'ac-general-service': 'ac-general-servicing',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug: segments } = await params;
  if (segments.length !== 1) return {};
  const rawSlug = normalizeSlug(segments[0]);
  const mappedServiceSlug = SERVICE_ALIAS_MAP[rawSlug] || rawSlug;

  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;

  const seoPage = store.pages.find(
    (p) => p.companyId === company.id && p.slug === rawSlug && p.status === 'published'
  );
  if (seoPage) {
    const canonical = resolveCanonicalUrl(siteUrl, seoPage.canonicalUrl, seoPage.slug);
    const ogTitle = seoPage.ogTitle || seoPage.seoTitle;
    const ogDesc = seoPage.ogDescription || seoPage.metaDescription;
    const isNoIndex = seoPage.noindex || seoPage.robotsDirective.toLowerCase().includes('noindex');
    return {
      title: seoPage.seoTitle,
      description: seoPage.metaDescription,
      alternates: { canonical },
      robots: isNoIndex ? { index: false, follow: true } : { index: true, follow: true },
      openGraph: {
        title: ogTitle,
        description: ogDesc,
        url: canonical,
        type: 'website',
        ...(seoPage.ogImage ? { images: [{ url: seoPage.ogImage }] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: ogTitle,
        description: ogDesc,
      },
    };
  }

  const service = store.services.find(
    (s) => s.companyId === company.id && s.slug === mappedServiceSlug && s.isPublished
  );
  if (service) {
    const canonical = buildCanonicalUrl(siteUrl, rawSlug);
    const title = `${service.name} in ${company.city} | ${company.name}`.slice(0, 60);
    const priceHint = service.startingPriceInr ? ` From ₹${service.startingPriceInr}.` : '';
    const description = `${service.shortDescription} Book ${service.name} in ${company.city}.${priceHint} Call ${company.primaryPhone}.`.slice(0, 155);
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  }

  return {};
}

export default async function FlatSeoOrServicePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug: segments } = await params;
  // Enforce flat URL structure (no nested arbitrary folders)
  if (segments.length !== 1) {
    notFound();
  }

  const rawSlug = normalizeSlug(segments[0]);
  const mappedServiceSlug = SERVICE_ALIAS_MAP[rawSlug] || rawSlug;
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;

  // 1. Check 301 Redirects
  const redirectMatch = store.redirects.find(
    (r) => r.companyId === company.id && r.fromSlug === rawSlug
  );
  if (redirectMatch) {
    permanentRedirect(`/${redirectMatch.toSlug}/`);
  }

  const services = store.services.filter((s) => s.companyId === company.id && s.isPublished);
  const brands = store.brands.filter((b) => b.companyId === company.id && b.isPublished);
  const acTypes = store.acTypes.filter((t) => t.companyId === company.id && t.isActive);
  const locations = store.locations.filter((l) => l.companyId === company.id && l.isPublished);
  const localities = store.localities.filter((a) => a.companyId === company.id && a.isPublished);
  const companyFaqs = store.faqs.filter((f) => f.companyId === company.id && f.isPublished);

  // 2. Check Published Flat SEO Landing Page
  const seoPage = store.pages.find(
    (p) => p.companyId === company.id && p.slug === rawSlug && p.status === 'published'
  );

  if (seoPage) {
    const linkedService = services.find((s) => s.id === seoPage.serviceId) || services[0];
    const linkedBrand = seoPage.brandId ? brands.find((b) => b.id === seoPage.brandId) : null;
    const linkedLocation = seoPage.locationId
      ? locations.find((l) => l.id === seoPage.locationId)
      : null;
    const linkedLocality = seoPage.localityId
      ? localities.find((a) => a.id === seoPage.localityId)
      : null;

    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Service Areas', path: '/service-areas/' },
      { name: seoPage.h1, path: `/${seoPage.slug}/` },
    ];

    // Prefer page-specific AEO answers + at most 2 relevant company FAQs
    const relevantCompanyFaqs = companyFaqs.filter(
      (f) =>
        (linkedService && f.serviceId === linkedService.id) ||
        (linkedBrand && f.brandId === linkedBrand.id) ||
        (!f.serviceId && !f.brandId)
    );
    const combinedFaqs =
      seoPage.aeoAnswers.length >= 2
        ? [...seoPage.aeoAnswers, ...relevantCompanyFaqs.slice(0, 2)]
        : [...seoPage.aeoAnswers, ...relevantCompanyFaqs.slice(0, 3)];

    const schemas = buildPageJsonLd({
      siteUrl,
      company,
      page: seoPage,
      service: linkedService,
      brand: linkedBrand,
      location: linkedLocation,
      locality: linkedLocality,
      breadcrumbs,
      faqs: combinedFaqs,
    });

    const publishedCompanyPages = store.pages.filter(
      (p) => p.companyId === company.id && p.status === 'published' && p.id !== seoPage.id
    );

    const relatedServicePages = publishedCompanyPages
      .filter(
        (p) =>
          p.pageType === 'city_service' &&
          (!seoPage.locationId || p.locationId === seoPage.locationId)
      )
      .slice(0, 7);

    const relatedBrandPages = publishedCompanyPages
      .filter(
        (p) =>
          p.pageType === 'brand_service_city' &&
          (!seoPage.locationId || p.locationId === seoPage.locationId)
      )
      .slice(0, 8);

    const relatedLocalityPages = publishedCompanyPages
      .filter(
        (p) =>
          p.pageType === 'locality_service' &&
          (!seoPage.locationId || p.locationId === seoPage.locationId)
      )
      .slice(0, 10);

    return (
      <PublicShell company={company}>
        <JsonLdScript schemas={schemas} />

        {/* Breadcrumbs + Hero */}
        <section className="py-12 lg:py-16 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">Home</Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link href="/service-areas/" className="hover:text-[var(--text-primary)] transition-colors">Service Areas</Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[var(--text-primary)] truncate">{seoPage.h1}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-7 space-y-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[var(--accent-secondary)]">
                  {company.name}
                  {linkedLocality ? ` · ${linkedLocality.name} (${linkedLocality.pinCode})` : ''}
                  {linkedLocation ? ` · ${linkedLocation.city}, ${linkedLocation.state}` : ''}
                  {linkedBrand ? ` · ${linkedBrand.name} Specialist` : ''}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] leading-tight text-balance">
                  {seoPage.h1}
                </h1>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">{seoPage.summary}</p>
                <HeroCtaRow company={company} pageUrl={`/${seoPage.slug}/`} />
              </div>

              <div className="lg:col-span-5 relative min-h-[260px] rounded-xl overflow-hidden border border-[var(--border-strong)]">
                <Image
                  src={linkedService?.imageUrl || '/images/hero-ac-technician.jpg'}
                  alt={seoPage.h1}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Body, Coverage & Internal Links */}
        <section className="py-14 border-b border-[var(--border-subtle)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-8">
              <div className="prose prose-theme max-w-none prose-headings:text-[var(--text-primary)] prose-headings:font-bold prose-p:text-[var(--text-secondary)] prose-li:text-[var(--text-secondary)] prose-ul:list-disc prose-ul:pl-5 prose-strong:text-[var(--text-primary)]">
                <Markdown>{seoPage.bodyMarkdown}</Markdown>
              </div>

              {linkedLocation && (
                <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <MapPin className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                    <span>
                      {linkedLocality
                        ? `${linkedLocality.name}, ${linkedLocation.city} Dispatch Info`
                        : `${linkedLocation.city} Coverage Areas`}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {linkedLocality
                      ? `${linkedLocality.description} Also serving nearby zones across ${linkedLocation.serviceCoverage}.`
                      : linkedLocation.serviceCoverage}
                  </p>
                </div>
              )}

              {linkedBrand && (
                <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                    <span>Common {linkedBrand.name} AC Issues Resolved</span>
                  </div>
                  <ul className="space-y-2">
                    {linkedBrand.commonProblems.map((prob) => (
                      <li key={prob} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{prob}</span>
                      </li>
                    ))}
                  </ul>
                  {!linkedBrand.officialAuthorized && (
                    <p className="text-xs text-[var(--text-muted)] pt-2">
                      Independent multi-brand service disclosure: {company.name} is not an OEM-authorized manufacturer center unless explicitly noted.
                    </p>
                  )}
                </div>
              )}

              {combinedFaqs.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                    Frequently Asked Questions — {seoPage.h1}
                  </h2>
                  <FaqAccordion items={combinedFaqs} />
                </div>
              )}

              {/* Structured Internal Linking: Brands & Localities */}
              {(relatedBrandPages.length > 0 || relatedLocalityPages.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  {relatedBrandPages.length > 0 && (
                    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        Brand AC Service in {linkedLocation?.city || company.city}
                      </h3>
                      <div className="space-y-2">
                        {relatedBrandPages.map((bp) => (
                          <Link
                            key={bp.id}
                            href={`/${bp.slug}/`}
                            className="flex items-center justify-between text-xs text-[var(--text-secondary)] hover:text-[var(--accent-secondary)] transition-colors"
                          >
                            <span className="truncate">{bp.h1}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {relatedLocalityPages.length > 0 && (
                    <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        Localities Served in {linkedLocation?.city || company.city}
                      </h3>
                      <div className="space-y-2">
                        {relatedLocalityPages.map((lp) => (
                          <Link
                            key={lp.id}
                            href={`/${lp.slug}/`}
                            className="flex items-center justify-between text-xs text-[var(--text-secondary)] hover:text-[var(--accent-secondary)] transition-colors"
                          >
                            <span className="truncate">{lp.h1}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="sticky top-24 space-y-6">
                <BookingForm
                  company={company}
                  services={services}
                  brands={brands}
                  acTypes={acTypes}
                  locations={locations}
                  defaultService={linkedService?.name}
                  defaultBrand={linkedBrand?.name}
                  defaultCity={linkedLocation?.city || company.city}
                  landingPage={`/${seoPage.slug}/`}
                />

                {relatedServicePages.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Related AC Services in {linkedLocation?.city || company.city}
                    </h3>
                    <div className="space-y-2">
                      {relatedServicePages.map((rp) => (
                        <Link
                          key={rp.id}
                          href={`/${rp.slug}/`}
                          className="flex items-center justify-between text-xs text-[var(--text-secondary)] hover:text-[var(--accent-secondary)] transition-colors"
                        >
                          <span className="truncate">{rp.h1}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </PublicShell>
    );
  }

  // 3. Check Core Service Routes (/ac-repair/, /ac-installation/, etc.)
  const service = services.find((s) => s.slug === mappedServiceSlug);
  if (service) {
    const breadcrumbs = [
      { name: 'Home', path: '/' },
      { name: 'Services', path: '/services/' },
      { name: service.name, path: `/${rawSlug}/` },
    ];
    const schemas = buildPageJsonLd({
      siteUrl,
      company,
      service,
      breadcrumbs,
      faqs: companyFaqs.slice(0, 4),
    });

    return (
      <PublicShell company={company}>
        <JsonLdScript schemas={schemas} />

        <section className="py-12 lg:py-16 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Link href="/" className="hover:text-[var(--text-primary)] transition-colors">Home</Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link href="/services/" className="hover:text-[var(--text-primary)] transition-colors">Services</Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-[var(--text-primary)]">{service.name}</span>
            </nav>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-7 space-y-6 flex flex-col justify-center">
                <p className="text-xs font-medium text-[var(--accent-secondary)]">
                  {company.name} · {service.estimatedDuration} · {service.warrantyText}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] text-balance">
                  {service.name}
                </h1>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed">{service.fullDescription}</p>
                <div className="flex items-center gap-4 text-sm">
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {service.startingPriceInr ? `Starting ₹${service.startingPriceInr}` : 'Custom Inspection Quote'}
                  </span>
                </div>
                <HeroCtaRow company={company} pageUrl={`/${rawSlug}/`} />
              </div>

              <div className="lg:col-span-5 relative min-h-[260px] rounded-xl overflow-hidden border border-[var(--border-strong)]">
                <Image
                  src={service.imageUrl || '/images/hero-ac-technician.jpg'}
                  alt={service.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-6 space-y-6">
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Inspection &amp; Service Checklist</h2>
              <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
                {service.checklist.map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              <FaqAccordion items={companyFaqs.slice(0, 4)} />
            </div>

            <div className="lg:col-span-6">
              <BookingForm
                company={company}
                services={services}
                brands={brands}
                acTypes={acTypes}
                locations={locations}
                defaultService={service.name}
                landingPage={`/${rawSlug}/`}
              />
            </div>
          </div>
        </section>
      </PublicShell>
    );
  }

  notFound();
}
