import Link from 'next/link';
import { ArrowLeft, Wrench, Phone } from 'lucide-react';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';

export default async function NotFound() {
  const { company } = await resolvePublicCompany();

  return (
    <PublicShell company={company}>
      <section className="py-24 px-4 sm:px-6 max-w-3xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] text-[var(--accent-secondary)]">
          <Wrench className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-3">
          <p className="font-mono text-xs text-[var(--accent-secondary)] uppercase tracking-wider">404 — Route Not Found</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight">
            This AC Service Page Could Not Be Located
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto">
            The service URL may have moved or been updated. Explore our active city service centers, core AC repair pages, or book a technician directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-dk)] text-sm font-medium text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/service-areas/"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <span>Browse Service Cities</span>
          </Link>
          <Link
            href="/book-service/"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] text-sm font-medium text-[var(--text-primary)] transition-colors"
          >
            <Phone className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
            <span>Book AC Service</span>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
