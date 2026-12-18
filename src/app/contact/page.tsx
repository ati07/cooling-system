import type { Metadata } from 'next';
import { Phone, Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';
import { BookingForm } from '@/components/public/BookingForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `Contact ${company.name} — Phone, WhatsApp & Service Inquiry`,
    description: `Call ${company.primaryPhone}, chat on WhatsApp, or submit an AC service inquiry to ${company.name} in ${company.city}.`,
    alternates: { canonical: '/contact/' },
  };
}

export default async function ContactPage() {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const services = store.services.filter((s) => s.companyId === company.id && s.isPublished);
  const brands = store.brands.filter((b) => b.companyId === company.id && b.isPublished);
  const acTypes = store.acTypes.filter((t) => t.companyId === company.id && t.isActive);
  const locations = store.locations.filter((l) => l.companyId === company.id && l.isPublished);

  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  return (
    <PublicShell company={company}>
      <section className="py-14 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[var(--accent-secondary)]">{company.name} · Dispatch Desk</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">Contact Us</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            Reach our regional service coordinators by phone, WhatsApp, email, or online request form.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">Direct Channels</h2>
              <div className="space-y-3 text-sm text-[var(--text-secondary)]">
                <p className="flex items-center gap-3 text-[var(--text-primary)] tabular-nums">
                  <Phone className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  <a href={`tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`} className="hover:text-[var(--accent-secondary)]">
                    {company.primaryPhone}
                  </a>
                </p>
                <p className="flex items-center gap-3 text-[var(--status-emerald)]">
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    WhatsApp Dispatch (+{company.whatsappNumber})
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                  <a href={`mailto:${company.email}`} className="hover:text-[var(--text-primary)]">
                    {company.email}
                  </a>
                </p>
                <p className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[var(--accent-secondary)] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    {company.address}, {company.city}, {company.state} {company.pinCode}
                  </span>
                </p>
                <p className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                  <span>{company.operatingHours}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <BookingForm
              company={company}
              services={services}
              brands={brands}
              acTypes={acTypes}
              locations={locations}
              source="contact_form"
              landingPage="/contact/"
            />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
