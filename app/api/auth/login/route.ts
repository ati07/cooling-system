import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { mutateStore, readStore } from '@/db';
import {
  buildSessionCookieHeader,
  checkRateLimit,
  signSessionToken,
  verifyPassword,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: 'Too many login attempts. Try again shortly.' }, { status: 429 });
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const store = await readStore();

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && password === envPasscode) {
      const companyIds = store.companies.map((c) => c.id);
      const token = signSessionToken({
        userId: 'env-super-admin',
        email: email || 'admin@climacare-platform.example',
        name: 'Platform Super Admin',
        role: 'super_admin',
        companyIds,
      });
      const res = NextResponse.json({
        ok: true,
        token,
        user: {
          userId: 'env-super-admin',
          email: email || 'admin@climacare-platform.example',
          name: 'Platform Super Admin',
          role: 'super_admin',
          companyIds,
        },
      });
      res.headers.set('Set-Cookie', buildSessionCookieHeader(token, req));
      return res;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email && u.isActive);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const nowIso = new Date().toISOString();
    await mutateStore((data) => {
      const target = data.users.find((u) => u.id === user.id);
      if (target) target.lastLoginAt = nowIso;
      data.auditLogs.unshift({
        id: crypto.randomUUID(),
        companyId: null,
        actorEmail: user.email,
        action: 'ADMIN_LOGIN',
        entityType: 'user',
        entityId: user.id,
        details: { role: user.role },
        createdAt: nowIso,
      });
    });

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      companyIds: user.companyIds,
    });

    const res = NextResponse.json({
      ok: true,
      token,
      user: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        companyIds: user.companyIds,
      },
    });
    res.headers.set('Set-Cookie', buildSessionCookieHeader(token, req));
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid login request' }, { status: 400 });
  }
}
