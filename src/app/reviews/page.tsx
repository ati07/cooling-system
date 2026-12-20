import type { Metadata } from 'next';
import { Star } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `Verified Customer Reviews | ${company.name}`,
    description: `Read verified homeowner and commercial client reviews for ${company.name} AC repair and servicing.`,
    alternates: { canonical: '/reviews/' },
  };
}

export default async function ReviewsPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const reviews = store.testimonials.filter((r) => r.companyId === company.id && r.isPublished);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl).replace(/\/+$/, '');

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : TENANT.ratingValue;
  const reviewCount = reviews.length || parseInt(TENANT.reviewCount, 10);

  const reviewSchema = {
    '@context': 'https://schema.org',
    '@type': 'HVACBusiness',
    '@id': `${siteUrl}/#business`,
    name: company.name,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: avgRating,
      reviewCount: String(reviewCount),
      bestRating: '5',
      worstRating: '1',
    },
    review: reviews.slice(0, 10).map((r) => ({
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: String(r.rating),
        bestRating: '5',
        worstRating: '1',
      },
      author: { '@type': 'Person', name: r.customerName },
      reviewBody: r.quote,
      datePublished: r.createdAt.slice(0, 10),
    })),
  };

  return (
    <PublicShell company={company}>
      <JsonLdScript schemas={[reviewSchema]} />
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Client Feedback</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">Customer Reviews</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            Verified post-service feedback from residential and commercial air conditioner owners.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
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
                <p className="mt-0.5">{rev.customerRole} · {rev.city} · {rev.serviceName}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
