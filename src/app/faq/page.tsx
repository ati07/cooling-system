import type { Metadata } from 'next';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { buildPageJsonLd } from '@/lib/seo-engine';
import { PublicShell } from '@/components/public/PublicShell';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Repair & Maintenance FAQs | ${company.name}`,
    description: `Answers to common AC troubleshooting, refrigerant refilling, installation, and maintenance questions from ${company.name}.`,
    alternates: { canonical: '/faq/' },
  };
}

export default async function FaqPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const faqs = store.faqs.filter((f) => f.companyId === company.id && f.isPublished);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;
  const schemas = buildPageJsonLd({
    siteUrl,
    company,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'FAQs', path: '/faq/' },
    ],
    faqs: faqs.map((f) => ({ question: f.question, answer: f.answer })),
  });

  return (
    <PublicShell company={company}>
      <JsonLdScript schemas={schemas} />
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">Answer Engine &amp; Troubleshooting</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">Frequently Asked Questions</h1>
          <p className="text-base text-[var(--text-secondary)]">
            Clear technical answers about AC servicing intervals, refrigerant leaks, inverter PCBs, and installation standards.
          </p>
        </div>
      </section>
      <section className="py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <FaqAccordion items={faqs} />
        </div>
      </section>
    </PublicShell>
  );
}
