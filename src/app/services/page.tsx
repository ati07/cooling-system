import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { TENANT } from '@/config/tenant.config';
import { PublicShell } from '@/components/public/PublicShell';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Services & HVAC Solutions | ${company.name}`,
    description: `Explore all 13 air conditioner repair, installation, deep cleaning, gas refilling, PCB repair, and AMC plans by ${company.name}.`,
    alternates: { canonical: '/services/' },
  };
}

export default async function ServicesDirectoryPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const services = store.services.filter((s) => s.companyId === company.id && s.isPublished);
  const acTypes = store.acTypes.filter((t) => t.companyId === company.id && t.isActive);

  return (
    <PublicShell company={company}>
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Service Catalog</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] text-balance">
            {TENANT.pageContent.servicesPageH1}
          </h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            {TENANT.pageContent.servicesPageSubtext}
          </p>
        </div>
      </section>

      <section className="py-14 border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((svc, idx) => {
            const routeSlug = svc.slug === 'ac-general-servicing' ? 'ac-general-service' : svc.slug;
            return (
              <div
                key={svc.id}
                className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <p className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}. {svc.category === 'commercial' ? 'Commercial' : 'Residential'} · {svc.estimatedDuration}
                  </p>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">{svc.name}</h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{svc.fullDescription}</p>
                  <ul className="space-y-1.5 pt-2">
                    {svc.checklist.slice(0, 3).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <span className="font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                    {svc.startingPriceInr ? `₹${svc.startingPriceInr}+` : 'Custom Quote'}
                  </span>
                  <Link
                    href={`/${routeSlug}/`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors"
                  >
                    <span>View Service</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="py-14 bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">Supported AC Categories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {acTypes.map((t) => (
              <div key={t.id} className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--accent-secondary)]">
                  <span>{t.category === 'commercial' ? 'Commercial HVAC' : 'Residential AC'}</span>
                </div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{t.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
