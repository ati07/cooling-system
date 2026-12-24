'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, Phone, MessageCircle, X } from 'lucide-react';
import type { CompanyRecord } from '@/lib/types';
import { trackClientEvent } from './AnalyticsTracker';
import { ThemeToggle } from './ThemeToggle';

export function SiteHeader({ company }: { company: CompanyRecord }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-primary)]/90 backdrop-blur-md border-b border-[var(--border-subtle)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-24 flex items-center justify-between gap-8">
        {/* Zone 1: Logo */}
        <Link href="/" className="shrink-0 flex items-center" aria-label={company.name}>
          <Image
            src="/big-logo.png"
            alt={company.name}
            width={280}
            height={96}
            priority
            className="h-20 w-auto object-contain"
          />
        </Link>

        {/* Zone 2: Nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
        >
          {[
            { href: '/services/', label: 'Services' },
            { href: '/service-areas/', label: 'Service Areas' },
            { href: '/reviews/', label: 'Reviews' },
            { href: '/blog/', label: 'Blog' },
            { href: '/contact/', label: 'Contact' },
          ].map(({ href, label }) => {
            const isActive = pathname === href || pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Contact, Theme Toggle & CTA */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          <a
            href={telHref}
            onClick={() =>
              trackClientEvent({ companyId: company.id, eventName: 'phone_click', elementName: 'Header Call Button' })
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
            <span className="tabular-nums">{company.primaryPhone}</span>
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackClientEvent({ companyId: company.id, eventName: 'whatsapp_click', elementName: 'Header WhatsApp Button' })
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <Link
            href="/book-service/"
            onClick={() =>
              trackClientEvent({ companyId: company.id, eventName: 'booking_cta', elementName: 'Header Book Service' })
            }
            className="inline-flex items-center h-9 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-dk)] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            Book Service
          </Link>
        </div>

        {/* Mobile controls */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <ThemeToggle className="md:hidden" />
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-4 space-y-3">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-2 text-sm">
            {[
              { href: '/services/', label: 'Services' },
              { href: '/service-areas/', label: 'Service Areas' },
              { href: '/about/', label: 'About Us' },
              { href: '/faq/', label: 'FAQs' },
              { href: '/reviews/', label: 'Reviews' },
              { href: '/blog/', label: 'Blog' },
              { href: '/contact/', label: 'Contact' },
            ].map(({ href, label }) => {
              const isActive = pathname === href || pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-2 px-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] font-semibold'
                      : 'hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            <Link
              href="/book-service/"
              onClick={() => setMobileOpen(false)}
              className="py-2 px-3 rounded-lg bg-[var(--accent-primary)] text-white font-medium text-center"
            >
              Book Service
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
