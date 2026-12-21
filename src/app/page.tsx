import Image from 'next/image';
import Link from 'next/link';
import {
  Wrench,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Star,
  ThermometerSnowflake,
  Building2,
} from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { buildPageJsonLd } from '@/lib/seo-engine';
import { PublicShell } from '@/components/public/PublicShell';
import { HeroCtaRow, TrackedLink } from '@/components/public/TrackedCta';
import { BookingForm } from '@/components/public/BookingForm';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 3600;

export async function generateMetadata() {
  return {
    alternates: { canonical: TENANT.siteUrl },
    title: `AC Repair & Service in ${TENANT.city} | ${TENANT.companyName}`,
    description: `${TENANT.companyName} provides same-day AC repair, deep cleaning, gas refill & installation across all Lucknow localities. Starting ₹349. Call ${TENANT.primaryPhone}.`,
  };
}

export default async function HomePage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();

  const services = store.services.filter((s) => s.companyId === company.id && s.isPublished);
  const brands = store.brands.filter((b) => b.companyId === company.id && b.isPublished);
  const acTypes = store.acTypes.filter((t) => t.companyId === company.id && t.isActive);
  const locations = store.locations.filter((l) => l.companyId === company.id && l.isPublished);
  const cityLocation = locations.find((l) => l.city === TENANT.city);
  const localities = store.localities.filter(
    (a) => a.companyId === company.id && a.isPublished && a.locationId === cityLocation?.id
  );
  const faqs = store.faqs.filter((f) => f.companyId === company.id && f.isPublished);
  const reviews = store.testimonials.filter((r) => r.companyId === company.id && r.isPublished);
  const seoPages = store.pages.filter((p) => p.companyId === company.id && p.status === 'published');

  const residentialTypes = acTypes.filter((t) => t.category === 'residential');
  const commercialTypes = acTypes.filter((t) => t.category === 'commercial');

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;
  const schemas = buildPageJsonLd({
    siteUrl,
    company,
    breadcrumbs: [{ name: 'Home', path: '/' }],
    faqs: faqs.map((f) => ({ question: f.question, answer: f.answer })),
  });

  const WHY_US_ICONS = [ShieldCheck, Wrench, Clock, CheckCircle2];

  return (
    <PublicShell company={company}>
      <JsonLdScript schemas={schemas} />

      {/* 1–6. Hero Section */}
      <section className="border-b border-[var(--border-subtle)] bg-gradient-to-b from-[var(--bg-secondary)] to-[var(--bg-primary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-medium text-[var(--accent-secondary)] tracking-wide">
                  {company.name} · {company.city}, {company.state} · {company.operatingHours}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[var(--text-primary)] leading-[1.12] text-balance">
                  {TENANT.pageContent.homeH1}
                </h1>
                <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                  {company.description}
                </p>
              </div>

              <div className="space-y-6">
                <HeroCtaRow company={company} pageUrl="/" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[var(--border-subtle)]">
                  <div>
                    <p className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">19+</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">AC Brands Supported</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">10+</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">Lucknow Localities</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">30–90 Days</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">Workmanship Warranty</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">Same Day</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">Diagnostic Dispatch</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-card)]">
              <Image
                src="/images/hero-ac-technician.jpg"
                alt="HVAC technician inspecting a modern dark split air conditioner"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090B10]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4 text-xs text-white">
                <span>Certified Multi-Brand HVAC Diagnostics</span>
                <span className="font-mono text-white/90 tabular-nums">R32 · R410A · VRF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. AC Services Grid */}
      <section className="py-16 lg:py-20 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance">
                {TENANT.pageContent.servicesH2}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                {TENANT.pageContent.servicesSubtext}
              </p>
            </div>
            <Link
              href="/services/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>View All {services.length} Services</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.slice(0, 9).map((svc, idx) => {
              const routeSlug = svc.slug === 'ac-general-servicing' ? 'ac-general-service' : svc.slug;
              return (
                <TrackedLink
                  key={svc.id}
                  href={`/${routeSlug}/`}
                  companyId={company.id}
                  eventName="service_click"
                  elementName={svc.name}
                  className="group rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card hover:border-[var(--accent-primary)]/60 p-6 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="space-y-2.5">
                    <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                      0{idx + 1}. {svc.category === 'commercial' ? 'Commercial' : 'Residential'}
                    </p>
                    <h3 className="text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-secondary)] transition-colors">
                      {svc.name}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {svc.shortDescription}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="font-mono tabular-nums text-[var(--text-primary)]">
                      {svc.startingPriceInr ? `From ₹${svc.startingPriceInr}` : 'Custom Estimate'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-transform">
                      Details <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </TrackedLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Why Choose Us */}
      <section className="py-16 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance">
              Why Homeowners &amp; Facility Managers Choose {company.name}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              {TENANT.pageContent.whyUsSubtext}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TENANT.pageContent.whyUsCards.map((card, i) => {
              const Icon = WHY_US_ICONS[i];
              return (
                <div
                  key={card.title}
                  className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3"
                >
                  <Icon className="w-5 h-5 text-[var(--accent-secondary)]" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">{card.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. AC Brands Supported */}
      <section className="py-16 lg:py-20 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance">
                19+ AC Brands Supported by Multi-Brand Specialists
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                Independent repair, PCB diagnostics, installation, and servicing for leading inverter and fixed-speed units.
              </p>
            </div>
            <Link
              href="/book-service/"
              className="text-sm font-medium text-[var(--accent-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Book Brand Inspection
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {brands.map((brand) => {
              const matchingSeo = seoPages.find((p) => p.brandId === brand.id);
              const targetHref = matchingSeo
                ? `/${matchingSeo.slug}/`
                : `/${brand.slug}-ac-repair-service-center-${company.city.toLowerCase().replace(/\s+/g, '-')}/`;
              return (
                <TrackedLink
                  key={brand.id}
                  href={matchingSeo ? targetHref : `/book-service/?brand=${encodeURIComponent(brand.name)}`}
                  companyId={company.id}
                  eventName="brand_click"
                  elementName={brand.name}
                  className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/60 px-4 py-3.5 flex items-center justify-between gap-2 text-sm font-medium text-[var(--text-primary)] transition-colors"
                >
                  <span className="truncate">{brand.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                </TrackedLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10 & 11. Residential vs Commercial AC Services */}
      <section className="py-16 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card overflow-hidden flex flex-col">
            <div className="relative h-56 w-full">
              <Image
                src="/images/service-ac-installation.jpg"
                alt="Residential split and inverter AC outdoor unit installation"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-card)] via-transparent to-transparent" />
            </div>
            <div className="p-6 sm:p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-secondary)]">
                  <ThermometerSnowflake className="w-4 h-4" aria-hidden="true" />
                  <span>Residential Cooling</span>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">Home &amp; Apartment AC Services</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {TENANT.pageContent.residentialDesc}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)] pt-1">
                  {residentialTypes.map((t, i) => (
                    <span key={t.id}>
                      {t.name}
                      {i < residentialTypes.length - 1 ? ' ·' : ''}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                href="/ac-deep-cleaning/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors pt-2"
              >
                Explore Home AC Care <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card overflow-hidden flex flex-col">
            <div className="relative h-56 w-full">
              <Image
                src="/images/commercial-hvac-system.jpg"
                alt="Commercial rooftop VRF and central ducted HVAC infrastructure"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-card)] via-transparent to-transparent" />
            </div>
            <div className="p-6 sm:p-8 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-secondary)]">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  <span>Commercial HVAC</span>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)]">Office, Clinic &amp; Retail HVAC</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {TENANT.pageContent.commercialDesc}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)] pt-1">
                  {commercialTypes.map((t, i) => (
                    <span key={t.id}>
                      {t.name}
                      {i < commercialTypes.length - 1 ? ' ·' : ''}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                href="/ac-amc/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors pt-2"
              >
                View Commercial AMC Plans <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 12. How Our Service Works */}
      <section className="py-16 lg:py-20 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">How Our Service Works</h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Four transparent steps from service request to verified cooling performance.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Book Online or Call', desc: TENANT.pageContent.howItWorksStep1Desc },
              { step: '02', title: 'Diagnostic Inspection', desc: 'A background-verified technician checks electrical draw, airflow, and refrigerant pressure.' },
              { step: '03', title: 'Approve Clear Quote', desc: 'Review itemized labor and spare part charges before any repair or gas recharge begins.' },
              { step: '04', title: 'Test & Warranty Sign-Off', desc: 'We log supply-air cooling temperature and issue a 30–90 day workmanship warranty.' },
            ].map((item) => (
              <div key={item.step} className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
                <span className="font-mono text-sm font-semibold text-[var(--accent-secondary)] tabular-nums">
                  {item.step}.
                </span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Service Locations — Lucknow Localities */}
      <section className="py-16 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {TENANT.pageContent.serviceAreasH2}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                Same-day technician dispatch to your locality — click your area to see dedicated repair and service options.
              </p>
            </div>
            <Link href="/service-areas/" className="text-sm font-medium text-[var(--accent-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              View All Areas
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {localities.slice(0, 20).map((locality) => {
              const localityPage = seoPages.find(
                (p) => p.localityId === locality.id && p.slug.startsWith('ac-repair')
              );
              const href = localityPage ? `/${localityPage.slug}/` : `/service-areas/#${locality.slug}`;
              return (
                <TrackedLink
                  key={locality.id}
                  href={href}
                  companyId={company.id}
                  eventName="location_click"
                  elementName={locality.name}
                  className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card hover:border-[var(--accent-primary)]/60 p-5 space-y-2 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">{locality.name}</h3>
                    <MapPin className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{TENANT.city} · PIN {locality.pinCode}</p>
                  <p className="text-xs text-[var(--text-secondary)]">AC Repair · Service · Installation</p>
                </TrackedLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* 14. Genuine Customer Reviews */}
      <section className="py-16 lg:py-20 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">Verified Customer Reviews</h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                Feedback recorded after completed residential and commercial visits.
              </p>
            </div>
            <Link href="/reviews/" className="text-sm font-medium text-[var(--accent-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0">
              All Reviews
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.map((rev) => (
              <div key={rev.id} className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div role="img" className="flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">&ldquo;{rev.quote}&rdquo;</p>
                </div>
                <div className="pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  <p className="font-semibold text-[var(--text-primary)]">{rev.customerName}</p>
                  <p className="mt-0.5">
                    {rev.customerRole} · {rev.city} · {rev.serviceName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 15. FAQs */}
      <section className="py-16 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">Frequently Asked Questions</h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Clear answers on diagnostics, refrigerant charging, warranty, and scheduling.
            </p>
          </div>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      {/* 16. Contact & Booking Form */}
      <section id="book-service" className="py-16 lg:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Schedule an AC Technician Visit
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Submit your AC brand, city, and problem details for prompt confirmation by {company.name}.
            </p>
          </div>
          <BookingForm
            company={company}
            services={services}
            brands={brands}
            acTypes={acTypes}
            locations={locations}
            landingPage="/"
          />
        </div>
      </section>
    </PublicShell>
  );
}
