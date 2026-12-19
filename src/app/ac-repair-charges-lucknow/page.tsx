import type { Metadata } from 'next';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `AC Repair Service Charges in Lucknow 2025 — ${TENANT.companyName}`,
    description: `Transparent AC repair, servicing, gas refilling & installation charges in Lucknow. AC repair starts ₹349. No hidden fees. Same-day service by ${TENANT.companyName}.`,
    alternates: { canonical: '/ac-repair-charges-lucknow/' },
  };
}

const PRICING_FAQS = [
  {
    question: 'What is the minimum charge for AC repair in Lucknow?',
    answer: `AC repair starts at ₹349 for a basic diagnostic and fault fix by ${TENANT.companyName}. The technician shares an itemized estimate before replacing any part.`,
  },
  {
    question: 'How much does AC gas refilling cost in Lucknow?',
    answer: 'AC gas refilling (R32, R410A, or R22) starts at ₹2,299 and includes nitrogen leak testing, flare/brazing repair, 30-minute vacuum, and digital-scale refrigerant charging. We never top up without fixing the leak first.',
  },
  {
    question: 'What is the cost of AC deep cleaning in Lucknow?',
    answer: 'AC foam-jet deep cleaning starts at ₹699 per unit. This includes a waterproof jacket, alkaline coil foam, high-pressure jet wash of the evaporator and blower, drain flush, and outdoor condenser rinse.',
  },
  {
    question: 'How much does AC installation cost in Lucknow?',
    answer: 'Standard split AC installation starts at ₹1,499 and covers mounting plate alignment, torque-flared copper joints, 500-micron vacuum evacuation, and insulated drain routing.',
  },
  {
    question: 'Is there a visiting charge for AC technicians in Lucknow?',
    answer: `${TENANT.companyName} charges a nominal ₹149 inspection fee which is waived when you proceed with the repair or service.`,
  },
];

export default async function AcRepairChargesLucknowPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const services = store.services
    .filter((s) => s.companyId === company.id && s.isPublished && s.startingPriceInr !== null)
    .sort((a, b) => (a.startingPriceInr ?? 0) - (b.startingPriceInr ?? 0));

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

  const priceListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'AC Repair and Service Charges in Lucknow',
    description: `Transparent pricing for AC repair, deep cleaning, gas refilling, and installation services by ${company.name} in Lucknow.`,
    url: `${siteUrl}/ac-repair-charges-lucknow/`,
    itemListElement: services.map((svc, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Service',
        name: svc.name,
        description: svc.shortDescription,
        provider: {
          '@type': 'HVACBusiness',
          '@id': `${siteUrl}/#business`,
          name: company.name,
          telephone: company.primaryPhone,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Lucknow',
            addressRegion: 'Uttar Pradesh',
            addressCountry: 'IN',
          },
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: String(svc.startingPriceInr),
          eligibleRegion: { '@type': 'City', name: 'Lucknow' },
          availability: 'https://schema.org/InStock',
        },
      },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl + '/' },
      { '@type': 'ListItem', position: 2, name: 'AC Repair Charges Lucknow', item: siteUrl + '/ac-repair-charges-lucknow/' },
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PRICING_FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  const speakableSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `AC Repair Charges in Lucknow | ${company.name}`,
    url: `${siteUrl}/ac-repair-charges-lucknow/`,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '.price-summary', '.price-table'],
    },
  };

  return (
    <PublicShell company={company}>
      <JsonLdScript schemas={[priceListSchema, breadcrumbSchema, faqSchema, speakableSchema]} />

      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Lucknow Pricing</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            AC Repair &amp; Service Charges in Lucknow
          </h1>
          <p className="text-base text-[var(--text-secondary)] max-w-3xl price-summary">
            Transparent, no-hidden-fee pricing for every AC service. The technician provides a written estimate after
            physical diagnosis — you approve before work begins. Starting at <strong>₹349</strong>.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-sm price-table">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)] text-left">
                <tr>
                  <th className="px-5 py-3 font-semibold w-1/3">Service</th>
                  <th className="px-5 py-3 font-semibold">Starting Price</th>
                  <th className="px-5 py-3 font-semibold hidden sm:table-cell">Duration</th>
                  <th className="px-5 py-3 font-semibold hidden md:table-cell">Warranty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {services.map((svc) => (
                  <tr key={svc.id} className="bg-[var(--bg-card)] hover:bg-[var(--bg-secondary)] transition-colors">
                    <td className="px-5 py-4 font-medium text-[var(--text-primary)]">{svc.name}</td>
                    <td className="px-5 py-4 text-[var(--accent-primary)] font-semibold">
                      ₹{svc.startingPriceInr?.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4 text-[var(--text-secondary)] hidden sm:table-cell">
                      {svc.estimatedDuration}
                    </td>
                    <td className="px-5 py-4 text-[var(--text-secondary)] hidden md:table-cell">
                      {svc.warrantyText}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            * Prices shown are starting rates. Final cost depends on AC capacity, fault severity, and spare parts.
            GST extra where applicable. Inspection fee ₹149 (waived on service booking).
          </p>
        </div>
      </section>

      <section className="py-14 bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-8">
            Pricing FAQs
          </h2>
          <div className="space-y-6">
            {PRICING_FAQS.map((faq, idx) => (
              <div key={idx} className="border-b border-[var(--border-subtle)] pb-6 last:border-0">
                <h3 className="font-semibold text-[var(--text-primary)] mb-2">{faq.question}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            Book a Technician in Lucknow
          </h2>
          <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
            Same-day slots available across Gomti Nagar, Indira Nagar, Hazratganj, Aliganj, and all major Lucknow localities.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <a
              href="/book-service/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[var(--accent-primary)] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Book Online — Free Estimate
            </a>
            <a
              href={`tel:${company.primaryPhone}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold text-sm hover:bg-[var(--bg-secondary)] transition-colors"
            >
              Call {company.primaryPhone}
            </a>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
