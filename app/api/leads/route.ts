import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import { bookingFormSchema } from '@/lib/validation';
import { checkRateLimit, getSessionFromRequest, canAccessCompany } from '@/lib/auth';
import { publishActivityEvent } from '@/lib/realtime-bus';
import type { EmailNotificationRecord, LeadRecord, ActivityEventRecord } from '@/lib/types';

async function sendResendEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ status: EmailNotificationRecord['status']; errorMessage: string; provider: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      status: 'unconfigured',
      provider: 'resend',
      errorMessage: 'RESEND_API_KEY is not configured. Notification saved in audit queue.',
    };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return { status: 'failed', provider: 'resend', errorMessage: errText.slice(0, 250) };
    }
    return { status: 'sent', provider: 'resend', errorMessage: '' };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'resend',
      errorMessage: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const companyId = req.nextUrl.searchParams.get('companyId') || 'all';
  if (!canAccessCompany(session, companyId) && companyId !== 'all') {
    return NextResponse.json({ error: 'Forbidden company scope' }, { status: 403 });
  }
  const store = await readStore();
  const leads = store.leads.filter((l) => {
    if (session.role !== 'super_admin' && !session.companyIds.includes(l.companyId)) return false;
    if (companyId !== 'all' && l.companyId !== companyId) return false;
    return true;
  });
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`lead:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute before trying again.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = bookingFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.captchaChallengeAnswer.trim() !== input.captchaExpected.trim()) {
      return NextResponse.json(
        { error: 'Verification answer is incorrect. Please solve the check.' },
        { status: 400 }
      );
    }

    const store = await readStore();
    const company = store.companies.find(
      (c) => c.id === input.companyId || c.slug === input.companyId
    );
    if (!company || !company.isActive) {
      return NextResponse.json({ error: 'Selected service company is unavailable' }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const leadId = crypto.randomUUID();
    const prefix = company.slug.slice(0, 3).toUpperCase();
    const leadCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    const emailResult = await sendResendEmail({
      to: company.email,
      subject: `[${company.name}] New ${input.requestedService} Request (${leadCode})`,
      text: `Customer: ${input.customerName}\nPhone: ${input.phone}\nCity: ${input.city} (${input.pinCode})\nBrand: ${input.acBrand || 'Not specified'}\nService: ${input.requestedService}\nProblem: ${input.problemDescription || 'N/A'}`,
    });

    let conversionEvent: ActivityEventRecord | null = null;
    let createdLead: LeadRecord | null = null;

    await mutateStore((data) => {
      const lead: LeadRecord = {
        id: leadId,
        leadCode,
        companyId: company.id,
        customerName: input.customerName,
        phone: input.phone,
        whatsapp: input.whatsapp || input.phone.replace(/\D/g, ''),
        email: input.email || '',
        city: input.city,
        locality: input.locality || '',
        pinCode: input.pinCode || '',
        acBrand: input.acBrand || '',
        acType: input.acType || '',
        requestedService: input.requestedService,
        problemDescription: input.problemDescription || '',
        preferredDate: input.preferredDate || nowIso.slice(0, 10),
        preferredTime: input.preferredTime || 'Flexible',
        source: input.source,
        landingPage: input.landingPage || '/',
        assignedStaff: 'Unassigned',
        status: 'New',
        notes: [
          {
            id: crypto.randomUUID(),
            leadId,
            authorName: 'System',
            note: `Lead submitted via ${input.source} from ${input.landingPage}.`,
            createdAt: nowIso,
          },
        ],
        followUpDate: nowIso.slice(0, 10),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      data.leads.unshift(lead);
      createdLead = lead;

      data.emailNotifications.unshift({
        id: crypto.randomUUID(),
        companyId: company.id,
        leadId,
        recipient: company.email,
        subject: `[${company.name}] New ${input.requestedService} Request (${leadCode})`,
        provider: emailResult.provider,
        status: emailResult.status,
        errorMessage: emailResult.errorMessage,
        sentAt: nowIso,
      });

      const evt: ActivityEventRecord = {
        id: crypto.randomUUID(),
        companyId: company.id,
        visitorId: 'lead-visitor',
        sessionId: 'lead-session',
        leadId,
        eventName: 'form_submit',
        pageUrl: input.landingPage || '/book-service/',
        pageTitle: `${input.requestedService} Booking`,
        elementName: input.source === 'contact_form' ? 'Contact Form' : 'Booking Form',
        referrer: 'direct',
        trafficSource: 'Direct',
        device: 'Web',
        browser: 'Browser',
        os: 'OS',
        city: input.city,
        state: company.state,
        country: company.country,
        latitude: company.latitude,
        longitude: company.longitude,
        occurredAt: nowIso,
      };
      data.events.unshift(evt);
      conversionEvent = evt;
    });

    if (conversionEvent) {
      publishActivityEvent(conversionEvent);
    }

    const whatsappHref = `https://wa.me/${company.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
      `Hello ${company.name}, my booking reference is ${leadCode} for ${input.requestedService} in ${input.city}.`
    )}`;

    return NextResponse.json(
      {
        ok: true,
        lead: createdLead,
        leadCode,
        whatsappHref,
        emailStatus: emailResult.status,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Unable to submit service request' }, { status: 500 });
  }
}
