import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import { getSessionFromRequest, canAccessCompany } from '@/lib/auth';
import type { LeadStatus } from '@/lib/types';

const VALID_STATUSES = new Set<LeadStatus>([
  'New',
  'Contacted',
  'Follow-up',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
  'Lost',
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json()) as {
    status?: LeadStatus;
    assignedStaff?: string;
    followUpDate?: string;
    note?: string;
  };

  const store = await readStore();
  const existing = store.leads.find((l) => l.id === id);
  if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  if (!canAccessCompany(session, existing.companyId)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const updated = await mutateStore((data) => {
    const lead = data.leads.find((l) => l.id === id);
    if (!lead) return null;
    const nowIso = new Date().toISOString();
    if (body.status && VALID_STATUSES.has(body.status)) {
      lead.status = body.status;
    }
    if (typeof body.assignedStaff === 'string') {
      lead.assignedStaff = body.assignedStaff.trim() || 'Unassigned';
    }
    if (typeof body.followUpDate === 'string') {
      lead.followUpDate = body.followUpDate;
    }
    if (body.note && body.note.trim().length > 0) {
      lead.notes.unshift({
        id: crypto.randomUUID(),
        leadId: lead.id,
        authorName: session.name,
        note: body.note.trim(),
        createdAt: nowIso,
      });
    }
    lead.updatedAt = nowIso;
    data.auditLogs.unshift({
      id: crypto.randomUUID(),
      companyId: lead.companyId,
      actorEmail: session.email,
      action: 'LEAD_UPDATED',
      entityType: 'lead',
      entityId: lead.id,
      details: { status: lead.status, assignedStaff: lead.assignedStaff },
      createdAt: nowIso,
    });
    return lead;
  });

  return NextResponse.json({ ok: true, lead: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await context.params;
  const store = await readStore();
  const existing = store.leads.find((l) => l.id === id);
  if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  if (!canAccessCompany(session, existing.companyId)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await mutateStore((data) => {
    data.leads = data.leads.filter((l) => l.id !== id);
  });
  return NextResponse.json({ ok: true });
}
