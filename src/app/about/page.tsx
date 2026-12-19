import type { Metadata } from 'next';
import Image from 'next/image';
import { ShieldCheck, MapPin, Clock, Phone, Building2 } from 'lucide-react';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { TENANT } from '@/config/tenant.config';
import { PublicShell } from '@/components/public/PublicShell';
import { HeroCtaRow } from '@/components/public/TrackedCta';

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `About ${company.name} | AC Repair & HVAC in ${company.city}`,
    description: `${company.name} — certified AC repair, foam-jet deep cleaning & R410A gas charging in ${company.city}. Upfront quotes. Call ${company.primaryPhone}.`,
    alternates: { canonical: '/about/' },
  };
}

export default async function AboutPage() {
  const { company } = await resolvePublicCompany();

  return (
    <PublicShell company={company}>
      <section className="py-14 lg:py-20 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 space-y-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[var(--accent-secondary)]">About {company.name}</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] text-balance">
              {TENANT.pageContent.aboutH1}
            </h1>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">{company.description}</p>
            <HeroCtaRow company={company} pageUrl="/about/" />
          </div>
          <div className="lg:col-span-5 relative min-h-[260px] rounded-xl overflow-hidden border border-[var(--border-strong)]">
            <Image
              src="/images/service-deep-cleaning.jpg"
              alt="HVAC engineer calibrating split AC coil pressure"
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
            <MapPin className="w-5 h-5 text-[var(--accent-secondary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Headquarters</h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {company.address}, {company.city}, {company.state} {company.pinCode}, {company.country}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
            <Clock className="w-5 h-5 text-[var(--accent-secondary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Operating Hours</h2>
            <p className="text-sm text-[var(--text-secondary)]">{company.operatingHours}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {company.emergencyAvailable
                ? 'Same-day emergency dispatch available'
                : 'Standard scheduled slots'}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-3">
            <Building2 className="w-5 h-5 text-[var(--accent-secondary)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Business Credentials</h2>
            <p className="text-sm text-[var(--text-secondary)] flex items-center gap-2">
              <Phone className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="tabular-nums">{company.primaryPhone}</span>
            </p>
            {company.gstNumber && (
              <p className="text-xs font-mono text-[var(--text-muted)]">GST: {company.gstNumber}</p>
            )}
            {company.registrationNumber && (
              <p className="text-xs font-mono text-[var(--text-muted)]">Reg: {company.registrationNumber}</p>
            )}
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8">
          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[var(--status-emerald)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Independent Service Disclosure: {company.name} operates as an independent multi-brand HVAC service provider supporting out-of-warranty and post-installation maintenance across 19+ AC brands. Brand trademarks belong to their respective owners.
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
