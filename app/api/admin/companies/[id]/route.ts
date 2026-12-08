import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import { canAccessCompany, getSessionFromRequest } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  if (!canAccessCompany(session, id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const store = await readStore();
  if (!store.companies.some((c) => c.id === id)) {
    return NextResponse.json({ error: 'Company not found' }, { status: 404 });
  }

  const updated = await mutateStore((data) => {
    const comp = data.companies.find((c) => c.id === id);
    if (!comp) return null;

    const editableKeys = [
      'name',
      'tagline',
      'description',
      'primaryPhone',
      'secondaryPhone',
      'whatsappNumber',
      'whatsappDefaultMessage',
      'email',
      'address',
      'city',
      'state',
      'pinCode',
      'country',
      'operatingHours',
      'emergencyAvailable',
      'gstNumber',
      'registrationNumber',
      'primaryColor',
      'secondaryColor',
      'domains',
      'isActive',
    ] as const;

    for (const key of editableKeys) {
      if (body[key] !== undefined) {
        (comp as unknown as Record<string, unknown>)[key] = body[key];
      }
    }
    comp.updatedAt = new Date().toISOString();

    data.auditLogs.unshift({
      id: crypto.randomUUID(),
      companyId: comp.id,
      actorEmail: session.email,
      action: 'COMPANY_UPDATED',
      entityType: 'company',
      entityId: comp.id,
      details: { name: comp.name, isActive: comp.isActive },
      createdAt: comp.updatedAt,
    });
    return comp;
  });

  return NextResponse.json({ ok: true, company: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'super_admin') {
    return NextResponse.json({ error: 'Only Super Admin can delete companies' }, { status: 403 });
  }

  const { id } = await context.params;
  const store = await readStore();
  if (store.companies.length <= 1) {
    return NextResponse.json({ error: 'Cannot delete the last remaining company' }, { status: 400 });
  }

  await mutateStore((data) => {
    data.companies = data.companies.filter((c) => c.id !== id);
    data.auditLogs.unshift({
      id: crypto.randomUUID(),
      companyId: null,
      actorEmail: session.email,
      action: 'COMPANY_DELETED',
      entityType: 'company',
      entityId: id,
      details: {},
      createdAt: new Date().toISOString(),
    });
  });

  return NextResponse.json({ ok: true });
}
