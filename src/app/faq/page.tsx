import type { Metadata } from 'next';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { buildPageJsonLd } from '@/lib/seo-engine';
import { PublicShell } from '@/components/public/PublicShell';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { JsonLdScript } from '@/components/public/JsonLdScript';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Repair & Maintenance FAQs | ${company.name}`,
    description: `Answers to common AC troubleshooting, refrigerant refilling, installation, and maintenance questions from ${company.name}.`,
    alternates: { canonical: '/faq/' },
  };
}

export default async function FaqPage() {
  const { company, allActiveCompanies } = await resolvePublicCompany();
  const store = await readStore();
  const faqs = store.faqs.filter((f) => f.companyId === company.id && f.isPublished);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || 'http://localhost:3000';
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
    <PublicShell company={company} allCompanies={allActiveCompanies}>
      <JsonLdScript schemas={schemas} />
      <section className="py-14 border-b border-white/8 bg-[#121722]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[#22D3EE]">Answer Engine &amp; Troubleshooting</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Frequently Asked Questions</h1>
          <p className="text-base text-[#A1AAB8]">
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
