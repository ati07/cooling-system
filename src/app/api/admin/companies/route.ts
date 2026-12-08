import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import { getSessionFromRequest } from '@/lib/auth';
import { companySchema } from '@/lib/validation';
import { normalizeSlug } from '@/lib/seo-engine';
import type { CompanyRecord } from '@/lib/types';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const store = await readStore();
  const companies =
    session.role === 'super_admin'
      ? store.companies
      : store.companies.filter((c) => session.companyIds.includes(c.id));
  return NextResponse.json({ companies });
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only Super Admin can create companies' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = companySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid company payload' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const cleanSlug = normalizeSlug(input.slug || input.name);
    const store = await readStore();
    if (store.companies.some((c) => c.slug === cleanSlug)) {
      return NextResponse.json({ error: `Company slug "${cleanSlug}" already exists.` }, { status: 409 });
    }

    const nowIso = new Date().toISOString();
    const newId = crypto.randomUUID();
    const templateCompany = store.companies[0];

    const created = await mutateStore((data) => {
      const company: CompanyRecord = {
        id: newId,
        name: input.name,
        slug: cleanSlug,
        tagline: input.tagline,
        logoUrl: '',
        faviconUrl: '',
        description: input.description,
        primaryPhone: input.primaryPhone,
        secondaryPhone: input.secondaryPhone,
        whatsappNumber: input.whatsappNumber,
        whatsappDefaultMessage: input.whatsappDefaultMessage,
        email: input.email,
        address: input.address,
        city: input.city,
        state: input.state,
        pinCode: input.pinCode,
        country: input.country,
        googleMapsUrl: '',
        latitude: 26.8467,
        longitude: 80.9462,
        operatingHours: input.operatingHours,
        emergencyAvailable: input.emergencyAvailable,
        gstNumber: input.gstNumber,
        registrationNumber: input.registrationNumber,
        primaryColor: input.primaryColor,
        secondaryColor: input.secondaryColor,
        domains: input.domains,
        isActive: input.isActive,
        isDefault: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      data.companies.push(company);

      // Provision initial AC types, services, brands, and locations for the new tenant
      if (templateCompany) {
        for (const t of data.acTypes.filter((x) => x.companyId === templateCompany.id)) {
          data.acTypes.push({ ...t, id: `${newId.slice(0, 8)}-type-${t.slug}`, companyId: newId });
        }
        for (const s of data.services.filter((x) => x.companyId === templateCompany.id)) {
          data.services.push({ ...s, id: `${newId.slice(0, 8)}-svc-${s.slug}`, companyId: newId });
        }
        for (const b of data.brands.filter((x) => x.companyId === templateCompany.id)) {
          data.brands.push({ ...b, id: `${newId.slice(0, 8)}-brand-${b.slug}`, companyId: newId });
        }
        for (const l of data.locations.filter((x) => x.companyId === templateCompany.id)) {
          data.locations.push({ ...l, id: `${newId.slice(0, 8)}-loc-${l.slug}`, companyId: newId });
        }
      }

      data.auditLogs.unshift({
        id: crypto.randomUUID(),
        companyId: newId,
        actorEmail: session.email,
        action: 'COMPANY_CREATED',
        entityType: 'company',
        entityId: newId,
        details: { name: company.name, slug: company.slug },
        createdAt: nowIso,
      });

      return company;
    });

    return NextResponse.json({ ok: true, company: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create company' }, { status: 500 });
  }
}
