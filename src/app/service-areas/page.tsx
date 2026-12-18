import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { TENANT } from '@/config/tenant.config';
import { PublicShell } from '@/components/public/PublicShell';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Service Areas & City Centers | ${company.name}`,
    description: `Browse all Lucknow localities, PIN codes, and brand-specific landing pages served by ${company.name}.`,
    alternates: { canonical: '/service-areas/' },
  };
}

export default async function ServiceAreasPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const locations = store.locations.filter((l) => l.companyId === company.id && l.isPublished);
  const localities = store.localities.filter((a) => a.companyId === company.id && a.isPublished);
  const seoPages = store.pages.filter((p) => p.companyId === company.id && p.status === 'published');

  return (
    <PublicShell company={company}>
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Lucknow Coverage</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">{TENANT.pageContent.serviceAreasPageH1}</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            {TENANT.pageContent.serviceAreasPageSubtext}
          </p>
        </div>
      </section>

      <section className="py-14 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.map((loc) => {
            const locLocalities = localities.filter((a) => a.locationId === loc.id);
            const locPages = seoPages.filter((p) => p.locationId === loc.id);
            return (
              <div key={loc.id} id={loc.slug} className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">{loc.city}</h2>
                    <p className="text-xs text-[var(--text-muted)]">{loc.state} · PIN {loc.pinCode}</p>
                  </div>
                  <MapPin className="w-4 h-4 text-[var(--accent-secondary)] shrink-0 mt-1" aria-hidden="true" />
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{loc.serviceCoverage}</p>

                {locLocalities.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] space-y-1.5">
                    <span className="text-[var(--text-primary)] font-medium block">Served Localities:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {locLocalities.map((a) => {
                        const areaPage = seoPages.find((p) => p.localityId === a.id);
                        return areaPage ? (
                          <Link
                            key={a.id}
                            href={`/${areaPage.slug}/`}
                            className="px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition-colors"
                          >
                            {a.name} ({a.pinCode})
                          </Link>
                        ) : (
                          <span
                            key={a.id}
                            className="px-2 py-1 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                          >
                            {a.name} ({a.pinCode})
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {locPages.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">
                      Service &amp; Brand Pages ({locPages.length})
                    </p>
                    {locPages.slice(0, 12).map((p) => (
                      <Link
                        key={p.id}
                        href={`/${p.slug}/`}
                        className="flex items-center justify-between text-xs text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors"
                      >
                        <span className="truncate">{p.h1}</span>
                        <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
}
