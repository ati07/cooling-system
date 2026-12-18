import type { Metadata } from 'next';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';
import { BookingForm } from '@/components/public/BookingForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `Book AC Service or Repair | ${company.name}`,
    description: `Schedule same-day AC repair, installation, deep cleaning, or gas refilling with ${company.name}.`,
    alternates: { canonical: '/book-service/' },
  };
}

export default async function BookServicePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; brand?: string; city?: string }>;
}) {
  const sp = await searchParams;
  const { company } = await resolvePublicCompany();
  const store = await readStore();

  const services = store.services.filter((s) => s.companyId === company.id && s.isPublished);
  const brands = store.brands.filter((b) => b.companyId === company.id && b.isPublished);
  const acTypes = store.acTypes.filter((t) => t.companyId === company.id && t.isActive);
  const locations = store.locations.filter((l) => l.companyId === company.id && l.isPublished);

  return (
    <PublicShell company={company}>
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Online Scheduling</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">Book AC Service</h1>
          <p className="text-base text-[var(--text-secondary)]">
            Choose your service, AC brand, and city slot. Receive an instant booking reference and WhatsApp confirmation option.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <BookingForm
            company={company}
            services={services}
            brands={brands}
            acTypes={acTypes}
            locations={locations}
            defaultService={sp.service}
            defaultBrand={sp.brand}
            defaultCity={sp.city}
            source="booking_form"
            landingPage="/book-service/"
          />
        </div>
      </section>
    </PublicShell>
  );
}
