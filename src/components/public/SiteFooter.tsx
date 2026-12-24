'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Phone, MessageCircle, Mail, MapPin, Clock } from 'lucide-react';
import type { CompanyRecord } from '@/lib/types';
import { trackClientEvent } from './AnalyticsTracker';

export function SiteFooter({ company }: { company: CompanyRecord }) {
  const pathname = usePathname();
  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  return (
    <footer className="bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] pt-14 pb-20 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[var(--border-subtle)]">
          <div className="space-y-4">
            <Link href="/" aria-label={company.name}>
              <Image
                src="/big-logo.png"
                alt={company.name}
                width={280}
                height={96}
                className="h-24 w-auto object-contain"
              />
            </Link>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{company.description}</p>
            <div className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[var(--accent-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {company.address}, {company.city}, {company.state} {company.pinCode}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" aria-hidden="true" />
                <span>{company.operatingHours}</span>
              </p>
              {company.gstNumber && (
                <p className="font-mono text-[11px] text-[var(--text-muted)]">GST: {company.gstNumber}</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)] mb-4">Core AC Services</p>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {[
                { href: '/ac-repair/', label: 'AC Repair' },
                { href: '/ac-installation/', label: 'AC Installation' },
                { href: '/ac-uninstallation/', label: 'AC Uninstallation' },
                { href: '/ac-general-service/', label: 'AC General Servicing' },
                { href: '/ac-deep-cleaning/', label: 'AC Deep Cleaning' },
                { href: '/ac-gas-filling/', label: 'AC Gas Refilling' },
                { href: '/ac-maintenance/', label: 'AC Maintenance' },
                { href: '/ac-amc/', label: 'Annual Maintenance (AMC)' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className={`transition-colors ${
                      pathname === href
                        ? 'text-[var(--accent-primary)] font-semibold'
                        : 'hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)] mb-4">
              {company.city} Service Areas
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link
                  href={`/air-condition-service-center-${company.city.toLowerCase()}/`}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  AC Service Center {company.city}
                </Link>
              </li>
              <li>
                <Link
                  href={`/ac-repair-service-center-${company.city.toLowerCase()}/`}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  AC Repair {company.city}
                </Link>
              </li>
              <li>
                <Link
                  href={`/ac-installation-service-center-${company.city.toLowerCase()}/`}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  AC Installation {company.city}
                </Link>
              </li>
              <li>
                <Link
                  href={`/ac-gas-filling-service-center-${company.city.toLowerCase()}/`}
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  AC Gas Filling {company.city}
                </Link>
              </li>
              <li>
                <Link
                  href="/service-areas/"
                  className="hover:text-[var(--text-primary)] transition-colors text-[var(--accent-secondary)]"
                >
                  All Localities in Lucknow →
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold text-[var(--text-primary)]">Direct Contact</p>
            <div className="space-y-2.5">
              <a
                href={telHref}
                onClick={() =>
                  trackClientEvent({ companyId: company.id, eventName: 'phone_click', elementName: 'Footer Phone Link' })
                }
                className="flex items-center gap-2.5 text-sm text-[var(--text-primary)] hover:text-[var(--accent-secondary)] transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{company.primaryPhone}</span>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackClientEvent({ companyId: company.id, eventName: 'whatsapp_click', elementName: 'Footer WhatsApp Link' })
                }
                className="flex items-center gap-2.5 text-sm text-[var(--status-emerald)] hover:opacity-80 transition-opacity"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Dispatch</span>
              </a>
              <a
                href={`mailto:${company.email}`}
                onClick={() =>
                  trackClientEvent({ companyId: company.id, eventName: 'email_click', elementName: 'Footer Email Link' })
                }
                className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <Mail className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                <span>{company.email}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>
            © {new Date().getFullYear()} {company.name}. Independent multi-brand HVAC repair &amp; maintenance.
          </p>
          <div className="flex items-center gap-5">
            {[
              { href: '/about/', label: 'About' },
              { href: '/faq/', label: 'FAQs' },
              { href: '/blog/', label: 'Blog' },
              { href: '/admin', label: 'Admin Portal' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`transition-colors ${
                  pathname === href || pathname.startsWith(href)
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 h-13 bg-[var(--bg-secondary)]/95 backdrop-blur border-t border-[var(--border-subtle)] grid grid-cols-2">
        <a
          href={telHref}
          onClick={() =>
            trackClientEvent({ companyId: company.id, eventName: 'phone_click', elementName: 'Mobile Sticky Call' })
          }
          className="flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[var(--accent-primary)]"
        >
          <Phone className="w-4 h-4" aria-hidden="true" />
          <span>Call Now</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackClientEvent({ companyId: company.id, eventName: 'whatsapp_click', elementName: 'Mobile Sticky WhatsApp' })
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
