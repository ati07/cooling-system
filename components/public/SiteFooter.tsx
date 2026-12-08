'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Phone, MessageCircle, Mail, MapPin, Clock, Building2 } from 'lucide-react';
import type { CompanyRecord } from '@/lib/types';
import { trackClientEvent } from './AnalyticsTracker';

export function SiteFooter({
  company,
  allCompanies,
}: {
  company: CompanyRecord;
  allCompanies: CompanyRecord[];
}) {
  const router = useRouter();
  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  async function handleSwitchCompany(slug: string) {
    await fetch('/api/company/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug }),
    });
    router.refresh();
  }

  return (
    <footer className="bg-[#090B10] border-t border-white/8 pt-14 pb-20 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">{company.name}</h3>
            <p className="text-sm text-[#A1AAB8] leading-relaxed">{company.description}</p>
            <div className="space-y-2 text-xs text-[#A1AAB8]">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {company.address}, {company.city}, {company.state} {company.pinCode}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#22D3EE] shrink-0" aria-hidden="true" />
                <span>{company.operatingHours}</span>
              </p>
              {company.gstNumber && (
                <p className="font-mono text-[11px] text-[#7D8796]">GST: {company.gstNumber}</p>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Core AC Services</h4>
            <ul className="space-y-2.5 text-sm text-[#A1AAB8]">
              <li><Link href="/ac-repair/" className="hover:text-white transition-colors">AC Repair</Link></li>
              <li><Link href="/ac-installation/" className="hover:text-white transition-colors">AC Installation</Link></li>
              <li><Link href="/ac-uninstallation/" className="hover:text-white transition-colors">AC Uninstallation</Link></li>
              <li><Link href="/ac-general-service/" className="hover:text-white transition-colors">AC General Servicing</Link></li>
              <li><Link href="/ac-deep-cleaning/" className="hover:text-white transition-colors">AC Deep Cleaning</Link></li>
              <li><Link href="/ac-gas-filling/" className="hover:text-white transition-colors">AC Gas Refilling</Link></li>
              <li><Link href="/ac-maintenance/" className="hover:text-white transition-colors">AC Maintenance</Link></li>
              <li><Link href="/ac-amc/" className="hover:text-white transition-colors">Annual Maintenance (AMC)</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">City Service Centers</h4>
            <ul className="space-y-2.5 text-sm text-[#A1AAB8]">
              <li><Link href="/air-condition-service-center-lucknow/" className="hover:text-white transition-colors">AC Service Center Lucknow</Link></li>
              <li><Link href="/ac-repair-service-center-lucknow/" className="hover:text-white transition-colors">AC Repair Lucknow</Link></li>
              <li><Link href="/daikin-ac-repair-service-center-lucknow/" className="hover:text-white transition-colors">Daikin AC Repair Lucknow</Link></li>
              <li><Link href="/air-condition-service-center-mumbai/" className="hover:text-white transition-colors">AC Service Center Mumbai</Link></li>
              <li><Link href="/air-condition-service-center-pune/" className="hover:text-white transition-colors">AC Service Center Pune</Link></li>
              <li><Link href="/lg-ac-installation-service-center-pune/" className="hover:text-white transition-colors">LG AC Installation Pune</Link></li>
              <li><Link href="/service-areas/" className="hover:text-white transition-colors text-[#22D3EE]">All 12 Cities & Localities</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white">Direct Contact</h4>
            <div className="space-y-2.5">
              <a
                href={telHref}
                onClick={() =>
                  trackClientEvent({
                    companyId: company.id,
                    eventName: 'phone_click',
                    elementName: 'Footer Phone Link',
                  })
                }
                className="flex items-center gap-2.5 text-sm text-white hover:text-[#22D3EE] transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
                <span>{company.primaryPhone}</span>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackClientEvent({
                    companyId: company.id,
                    eventName: 'whatsapp_click',
                    elementName: 'Footer WhatsApp Link',
                  })
                }
                className="flex items-center gap-2.5 text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Dispatch</span>
              </a>
              <a
                href={`mailto:${company.email}`}
                onClick={() =>
                  trackClientEvent({
                    companyId: company.id,
                    eventName: 'email_click',
                    elementName: 'Footer Email Link',
                  })
                }
                className="flex items-center gap-2.5 text-sm text-[#A1AAB8] hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />
                <span>{company.email}</span>
              </a>
            </div>

            {allCompanies.length > 1 && (
              <div className="pt-3 border-t border-white/8">
                <label
                  htmlFor="footer-company-switch"
                  className="flex items-center gap-1.5 text-xs text-[#A1AAB8] mb-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#3B82F6]" aria-hidden="true" />
                  <span>Active Regional Company</span>
                </label>
                <select
                  id="footer-company-switch"
                  value={company.slug}
                  onChange={(e) => handleSwitchCompany(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#121722] border border-white/12 px-2.5 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
                >
                  {allCompanies.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7D8796]">
          <p>
            © {new Date().getFullYear()} {company.name}. Independent multi-brand HVAC repair & maintenance.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/about/" className="hover:text-white transition-colors">About</Link>
            <Link href="/faq/" className="hover:text-white transition-colors">FAQs</Link>
            <Link href="/blog/" className="hover:text-white transition-colors">Blog</Link>
            <Link href="/admin" className="hover:text-white transition-colors">Admin Portal</Link>
          </div>
        </div>
      </div>

      {/* Compact Mobile Bottom Sticky CTA Bar (<= 52px tall, well under 15% cap) */}

      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 h-13 bg-[#121722]/95 backdrop-blur border-t border-white/10 grid grid-cols-2">
        <a
          href={telHref}
          onClick={() =>
            trackClientEvent({
              companyId: company.id,
              eventName: 'phone_click',
              elementName: 'Mobile Sticky Call',
            })
          }
          className="flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#3B82F6]"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          <span>Call Now</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackClientEvent({
              companyId: company.id,
              eventName: 'whatsapp_click',
              elementName: 'Mobile Sticky WhatsApp',
            })
          }
          className="flex items-center justify-center gap-2 text-xs font-semibold text-white bg-emerald-600"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </footer>
  );
}
