'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, Phone, MessageCircle, X } from 'lucide-react';
import type { CompanyRecord } from '@/lib/types';
import { trackClientEvent } from './AnalyticsTracker';

export function SiteHeader({ company }: { company: CompanyRecord }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  return (
    <header className="sticky top-0 z-40 bg-[#090B10]/90 backdrop-blur-md border-b border-white/8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {company.name}
        </Link>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#A1AAB8]"
        >
          <Link
            href="/services/"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Services
          </Link>
          <Link
            href="/service-areas/"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Service Areas
          </Link>
          <Link
            href="/reviews/"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Reviews
          </Link>
          <Link
            href="/blog/"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Blog
          </Link>
          <Link
            href="/contact/"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Contact
          </Link>
        </nav>

        {/* Zone 3: Contact & Primary CTA */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <a
            href={telHref}
            onClick={() =>
              trackClientEvent({
                companyId: company.id,
                eventName: 'phone_click',
                elementName: 'Header Call Button',
              })
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-white/12 bg-[#121722] text-xs font-medium text-white hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span className="tabular-nums">{company.primaryPhone}</span>
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackClientEvent({
                companyId: company.id,
                eventName: 'whatsapp_click',
                elementName: 'Header WhatsApp Button',
              })
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <Link
            href="/book-service/"
            onClick={() =>
              trackClientEvent({
                companyId: company.id,
                eventName: 'booking_cta',
                elementName: 'Header Book Service',
              })
            }
            className="inline-flex items-center h-9 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            Book Service
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/10 text-white hover:bg-white/5"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/8 bg-[#121722] px-4 py-4 space-y-3">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-2 text-sm">
            <Link href="/services/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              Services
            </Link>
            <Link href="/service-areas/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              Service Areas
            </Link>
            <Link href="/about/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              About Us
            </Link>
            <Link href="/faq/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              FAQs
            </Link>
            <Link href="/reviews/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              Reviews
            </Link>
            <Link href="/blog/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              Blog
            </Link>
            <Link href="/contact/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg hover:bg-white/5 text-[#A1AAB8] hover:text-white">
              Contact
            </Link>
            <Link href="/book-service/" onClick={() => setMobileOpen(false)} className="py-2 px-3 rounded-lg bg-[#3B82F6] text-white font-medium text-center">
              Book Service
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
