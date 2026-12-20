import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, Wrench, ArrowRight, Phone, CheckCircle2 } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { TENANT } from '@/config/tenant.config';
import { PublicShell } from '@/components/public/PublicShell';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Service Areas in Lucknow — All Localities | ${company.name}`,
    description: `${company.name} covers all 40 Lucknow localities. Find AC repair, installation & servicing near you — Gomti Nagar, Hazratganj, Khadra, Madiyav and more.`,
    alternates: { canonical: '/service-areas/' },
  };
}

export default async function ServiceAreasPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const localities = store.localities.filter((a) => a.companyId === company.id && a.isPublished);
  const seoPages  = store.pages.filter((p) => p.companyId === company.id && p.status === 'published');
  const services  = store.services.filter((s) => s.companyId === company.id && s.isPublished);

  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;

  return (
    <PublicShell company={company}>

      {/* ── Hero ── */}
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-medium text-[var(--accent-secondary)] uppercase tracking-wide">
            {company.name} · Lucknow Coverage
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            {TENANT.pageContent.serviceAreasPageH1}
          </h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            {TENANT.pageContent.serviceAreasPageSubtext}
          </p>

          {/* Stats row */}
          <div className="flex flex-wrap gap-6 pt-2">
            {[
              { label: 'Localities Covered', value: localities.length.toString() },
              { label: 'Services Offered',   value: services.length.toString()   },
              { label: 'Days a Week',         value: '7'                          },
              { label: 'Hour Window',         value: '2-hr'                       },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="text-2xl font-bold text-[var(--accent-primary)]">{value}</p>
                <p className="text-xs text-[var(--text-muted)]">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Locality cards grid ── */}
      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-6">
            All Lucknow Localities
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {localities.map((area) => {
              const repairPage = seoPages.find(
                (p) => p.localityId === area.id && p.slug.includes('ac-repair')
              );
              const installPage = seoPages.find(
                (p) => p.localityId === area.id && p.slug.includes('ac-installation')
              );

              return (
                <div
                  key={area.id}
                  className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors p-4 space-y-3 group theme-card"
                >
                  {/* Locality name + PIN */}
                  <div className="flex items-start justify-between gap-1">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)] leading-tight group-hover:text-[var(--accent-primary)] transition-colors">
                        {area.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono">
                        PIN {area.pinCode}
                      </p>
                    </div>
                    <MapPin className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                  </div>

                  {/* Service links */}
                  <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                    {repairPage ? (
                      <Link
                        href={`/${repairPage.slug}/`}
                        className="flex items-center gap-1.5 text-xs text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors"
                      >
                        <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>AC Repair</span>
                        <ArrowRight className="w-3 h-3 ml-auto shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                        <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>AC Repair</span>
                      </span>
                    )}
                    {installPage ? (
                      <Link
                        href={`/${installPage.slug}/`}
                        className="flex items-center gap-1.5 text-xs text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors"
                      >
                        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>AC Installation</span>
                        <ArrowRight className="w-3 h-3 ml-auto shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>AC Installation</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA strip ── */}
      <section className="py-10 bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">
              Don't see your locality?
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Call us — we cover all areas within Lucknow city limits.
            </p>
          </div>
          <a
            href={telHref}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-dk)] text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            {company.primaryPhone}
          </a>
        </div>
      </section>

    </PublicShell>
  );
}
