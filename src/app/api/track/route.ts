import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore, getNeonDb } from '@/db';
import * as schema from '@/db/schema';
import { publishActivityEvent } from '@/lib/realtime-bus';
import type { ActivityEventName, ActivityEventRecord } from '@/lib/types';

const ALLOWED_EVENTS = new Set<ActivityEventName>([
  'page_view',
  'page_exit',
  'scroll_milestone',
  'service_click',
  'brand_click',
  'location_click',
  'phone_click',
  'whatsapp_click',
  'email_click',
  'booking_cta',
  'form_interaction',
  'form_submit',
  'nav_click',
  'external_link_click',
]);

function inferTrafficSource(referrer: string): string {
  const r = referrer.toLowerCase();
  if (!r || r === 'direct') return 'Direct';
  if (r.includes('google.')) return 'Google Organic';
  if (r.includes('bing.') || r.includes('yahoo.')) return 'Search';
  if (r.includes('facebook.') || r.includes('instagram.') || r.includes('linkedin.')) return 'Social';
  return 'Referral';
}

function parseUserAgent(ua: string): { device: string; browser: string; os: string } {
  const device = /mobile|android|iphone/i.test(ua)
    ? 'Mobile'
    : /ipad|tablet/i.test(ua)
    ? 'Tablet'
    : 'Desktop';
  const browser = /edg/i.test(ua)
    ? 'Edge'
    : /chrome|crios/i.test(ua)
    ? 'Chrome'
    : /safari/i.test(ua)
    ? 'Safari'
    : /firefox/i.test(ua)
    ? 'Firefox'
    : 'Browser';
  const os = /android/i.test(ua)
    ? 'Android'
    : /iphone|ipad|ios/i.test(ua)
    ? 'iOS'
    : /mac os/i.test(ua)
    ? 'macOS'
    : /windows/i.test(ua)
    ? 'Windows'
    : 'Linux';
  return { device, browser, os };
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const eventsInput: Array<{
      companyId?: string;
      visitorId?: string;
      sessionId?: string;
      eventName?: string;
      pageUrl?: string;
      pageTitle?: string;
      elementName?: string;
      referrer?: string;
      city?: string;
      state?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
    }> = Array.isArray(raw?.events) ? raw.events : [raw];

    const store = await readStore();
    const ua = req.headers.get('user-agent') || '';
    const { device, browser, os } = parseUserAgent(ua);

    // Vercel IP geolocation headers (populated automatically on Vercel)
    const ipCity = req.headers.get('x-vercel-ip-city')
      ? decodeURIComponent(req.headers.get('x-vercel-ip-city')!)
      : null;
    const ipRegion = req.headers.get('x-vercel-ip-country-region') || null;
    const ipCountry = req.headers.get('x-vercel-ip-country') || null;
    const ipLat = req.headers.get('x-vercel-ip-latitude');
    const ipLng = req.headers.get('x-vercel-ip-longitude');
    const nowIso = new Date().toISOString();

    const created: ActivityEventRecord[] = [];

    await mutateStore((data) => {
      for (const item of eventsInput.slice(0, 20)) {
        const company =
          data.companies.find((c) => c.id === item.companyId) ||
          data.companies.find((c) => c.isDefault) ||
          data.companies[0];
        if (!company) continue;

        const eventName = ALLOWED_EVENTS.has(item.eventName as ActivityEventName)
          ? (item.eventName as ActivityEventName)
          : 'page_view';

        const visitorId = (item.visitorId || 'anon-' + crypto.randomUUID().slice(0, 8)).slice(0, 64);
        const sessionToken = (item.sessionId || 'sess-' + crypto.randomUUID().slice(0, 8)).slice(0, 64);
        const city = (ipCity || item.city || company.city || 'Lucknow').slice(0, 80);
        const state = (ipRegion || item.state || company.state || 'Uttar Pradesh').slice(0, 80);
        const country = (ipCountry || item.country || company.country || 'India').slice(0, 80);
        const lat = ipLat ? parseFloat(ipLat) : (typeof item.latitude === 'number' ? item.latitude : company.latitude);
        const lng = ipLng ? parseFloat(ipLng) : (typeof item.longitude === 'number' ? item.longitude : company.longitude);
        const referrer = (item.referrer || 'direct').slice(0, 250);
        const trafficSource = inferTrafficSource(referrer);
        const pageUrl = (item.pageUrl || '/').slice(0, 300);

        let session = data.sessions.find((s) => s.sessionToken === sessionToken);
        const existingVisitor = data.sessions.some(
          (s) => s.companyId === company.id && s.anonymousId === visitorId && s.sessionToken !== sessionToken
        );

        if (!session) {
          session = {
            id: crypto.randomUUID(),
            companyId: company.id,
            anonymousId: visitorId,
            sessionToken,
            landingPage: pageUrl,
            referrer,
            trafficSource,
            device,
            browser,
            os,
            city,
            state,
            country,
            latitude: lat,
            longitude: lng,
            durationSeconds: 15,
            pageViewCount: eventName === 'page_view' ? 1 : 0,
            isReturning: existingVisitor,
            isActive: true,
            startedAt: nowIso,
            lastActivityAt: nowIso,
          };
          data.sessions.unshift(session);
        } else {
          session.lastActivityAt = nowIso;
          session.isActive = true;
          session.durationSeconds = Math.max(
            session.durationSeconds + 12,
            Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000)
          );
          if (eventName === 'page_view') {
            session.pageViewCount += 1;
          }
        }

        const evt: ActivityEventRecord = {
          id: crypto.randomUUID(),
          companyId: company.id,
          visitorId,
          sessionId: session.id,
          leadId: null,
          eventName,
          pageUrl,
          pageTitle: (item.pageTitle || company.name).slice(0, 140),
          elementName: (item.elementName || '').slice(0, 120),
          referrer,
          trafficSource,
          device,
          browser,
          os,
          city,
          state,
          country,
          latitude: lat,
          longitude: lng,
          occurredAt: nowIso,
        };
        data.events.unshift(evt);
        if (data.events.length > 2500) {
          data.events = data.events.slice(0, 2500);
        }
        created.push(evt);
      }
    });

    // Persist intent events directly to Neon (fire-and-forget, non-blocking)
    const intentEvents = created.filter((e) =>
      ['phone_click', 'whatsapp_click', 'form_submit', 'booking_cta'].includes(e.eventName)
    );
    if (intentEvents.length) {
      const db = getNeonDb();
      db.insert(schema.activityEvents)
        .values(
          intentEvents.map((e) => ({
            id: e.id,
            companyId: e.companyId,
            eventName: e.eventName,
            pageUrl: e.pageUrl,
            pageTitle: e.pageTitle,
            elementName: e.elementName,
            referrer: e.referrer,
            trafficSource: e.trafficSource,
            device: e.device,
            browser: e.browser,
            os: e.os,
            city: e.city,
            state: e.state,
            country: e.country,
            latitude: e.latitude ?? null,
            longitude: e.longitude ?? null,
            occurredAt: new Date(e.occurredAt),
          }))
        )
        .onConflictDoNothing()
        .catch(() => {});
    }

    for (const evt of created) {
      publishActivityEvent(evt);
    }

    return NextResponse.json({ ok: true, recorded: created.length, companyCount: store.companies.length });
  } catch {
    return NextResponse.json({ error: 'Invalid tracking payload' }, { status: 400 });
  }
}
