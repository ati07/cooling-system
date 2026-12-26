'use client';

import { useEffect, useState } from 'react'; // useState kept for consentState
import { usePathname } from 'next/navigation';
import type { ActivityEventName } from '@/lib/types';

const VISITOR_KEY = 'climacare_vid';
const SESSION_KEY = 'climacare_sid';
const CONSENT_KEY = 'climacare_consent';

function getOrCreateId(storage: Storage, key: string, prefix: string): string {
  const existing = storage.getItem(key);
  if (existing) return existing;
  const generated = `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
  storage.setItem(key, generated);
  return generated;
}

export function trackClientEvent(params: {
  companyId: string;
  eventName: ActivityEventName;
  elementName: string;
  pageUrl?: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    const consentRaw = window.localStorage.getItem(CONSENT_KEY);
    if (consentRaw === 'declined') return;

    const visitorId = getOrCreateId(window.localStorage, VISITOR_KEY, 'vis');
    const sessionId = getOrCreateId(window.sessionStorage, SESSION_KEY, 'sess');
    const payload = {
      companyId: params.companyId,
      visitorId,
      sessionId,
      eventName: params.eventName,
      pageUrl: params.pageUrl || window.location.pathname,
      pageTitle: document.title,
      elementName: params.elementName,
      referrer: document.referrer || 'direct',
    };

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/track', blob);
    } else {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }

    // Forward to GTM / GA4
    if (Array.isArray((window as any).dataLayer)) {
      (window as any).dataLayer.push({
        event: params.eventName,
        element_name: params.elementName,
        page_url: payload.pageUrl,
      });
    }
  } catch {
    // Ignore storage/network restrictions
  }
}

export function AnalyticsTracker({ companyId }: { companyId: string }) {
  const pathname = usePathname();
  const [consentState, setConsentState] = useState<'unknown' | 'accepted' | 'declined'>('accepted');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) window.localStorage.setItem(CONSENT_KEY, 'accepted');
      setConsentState(saved === 'declined' ? 'declined' : 'accepted');
    } catch {
      setConsentState('accepted');
    }
  }, []);

  useEffect(() => {
    if (consentState === 'declined') return;
    trackClientEvent({
      companyId,
      eventName: 'page_view',
      elementName: 'Route Navigation',
      pageUrl: pathname,
    });
  }, [companyId, pathname, consentState]);

  useEffect(() => {
    if (consentState === 'declined') return;
    let reached75 = false;
    const onScroll = () => {
      if (reached75) return;
      const doc = document.documentElement;
      const scrolled = doc.scrollTop / Math.max(1, doc.scrollHeight - doc.clientHeight);
      if (scrolled >= 0.75) {
        reached75 = true;
        trackClientEvent({
          companyId,
          eventName: 'scroll_milestone',
          elementName: 'Scroll 75%',
          pageUrl: pathname,
        });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [companyId, pathname, consentState]);

  return null;
}
