import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import { buildSessionCookieHeader, hashPassword, signSessionToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (hasEnvPasscode) {
      return NextResponse.json(
        { error: 'Bootstrap disabled because ADMIN_PASSCODE environment secret is configured.' },
        { status: 403 }
      );
    }

    const store = await readStore();
    if (store.users.some((u) => u.role === 'super_admin' && u.isActive)) {
      return NextResponse.json(
        { error: 'Super Admin account has already been claimed. Please sign in.' },
        { status: 409 }
      );
    }

    const body = (await req.json()) as { email?: string; name?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const name = (body.name || 'Super Admin').trim();
    const password = body.password || '';

    if (!email.includes('@') || password.length < 8) {
      return NextResponse.json(
        { error: 'Provide a valid email and a password of at least 8 characters.' },
        { status: 400 }
      );
    }

    const userId = crypto.randomUUID();
    const companyIds = store.companies.map((c) => c.id);
    const nowIso = new Date().toISOString();

    await mutateStore((data) => {
      if (data.users.some((u) => u.role === 'super_admin' && u.isActive)) {
        throw new Error('Already claimed');
      }
      data.users.push({
        id: userId,
        email,
        name,
        passwordHash: hashPassword(password),
        role: 'super_admin',
        companyIds,
        isActive: true,
        lastLoginAt: nowIso,
        createdAt: nowIso,
      });
      data.auditLogs.unshift({
        id: crypto.randomUUID(),
        companyId: null,
        actorEmail: email,
        action: 'SUPER_ADMIN_CLAIMED',
        entityType: 'user',
        entityId: userId,
        details: { role: 'super_admin' },
        createdAt: nowIso,
      });
    });

    const token = signSessionToken({
      userId,
      email,
      name,
      role: 'super_admin',
      companyIds,
    });

    const res = NextResponse.json({
      ok: true,
      token,
      user: { userId, email, name, role: 'super_admin', companyIds },
    });
    res.headers.set('Set-Cookie', buildSessionCookieHeader(token, req));
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to claim admin account' },
      { status: 400 }
    );
  }
}
