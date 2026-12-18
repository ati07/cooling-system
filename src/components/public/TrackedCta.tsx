'use client';

import Link from 'next/link';
import { Phone, MessageCircle, CalendarCheck } from 'lucide-react';
import type { ActivityEventName, CompanyRecord } from '@/lib/types';
import { trackClientEvent } from './AnalyticsTracker';

export function HeroCtaRow({
  company,
  pageUrl = '/',
}: {
  company: CompanyRecord;
  pageUrl?: string;
}) {
  const telHref = `tel:${company.primaryPhone.replace(/[^\d+]/g, '')}`;
  const waHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    company.whatsappDefaultMessage
  )}`;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/book-service/"
        onClick={() =>
          trackClientEvent({
            companyId: company.id,
            eventName: 'booking_cta',
            elementName: 'Hero Book Service CTA',
            pageUrl,
          })
        }
        className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-dk)] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
      >
        <CalendarCheck className="w-4 h-4" aria-hidden="true" />
        <span>Book Service</span>
      </Link>
      <a
        href={telHref}
        onClick={() =>
          trackClientEvent({
            companyId: company.id,
            eventName: 'phone_click',
            elementName: 'Hero Call Now CTA',
            pageUrl,
          })
        }
        className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-strong)] text-sm font-medium text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 theme-card"
      >
        <Phone className="w-4 h-4 text-[var(--accent-secondary)]" aria-hidden="true" />
        <span className="tabular-nums">Call {company.primaryPhone}</span>
      </a>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackClientEvent({
            companyId: company.id,
            eventName: 'whatsapp_click',
            elementName: 'Hero WhatsApp CTA',
            pageUrl,
          })
        }
        className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        <span>WhatsApp Now</span>
      </a>
    </div>
  );
}

export function TrackedLink({
  href,
  companyId,
  eventName,
  elementName,
  className,
  children,
}: {
  href: string;
  companyId: string;
  eventName: ActivityEventName;
  elementName: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={() =>
        trackClientEvent({
          companyId,
          eventName,
          elementName,
        })
      }
      className={className}
    >
      {children}
    </Link>
  );
}
