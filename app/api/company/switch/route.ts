import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/db';
import { ACTIVE_COMPANY_COOKIE } from '@/lib/company-resolver';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { slug?: string };
    const slug = (body.slug || '').trim();
    const store = await readStore();
    const match = store.companies.find(
      (c) => c.isActive && (c.slug === slug || c.id === slug)
    );
    if (!match) {
      return NextResponse.json({ error: 'Company not found or inactive' }, { status: 404 });
    }
    const res = NextResponse.json({ ok: true, company: { id: match.id, slug: match.slug, name: match.name } });
    res.headers.set(
      'Set-Cookie',
      `${ACTIVE_COMPANY_COOKIE}=${match.slug}; Path=/; Max-Age=2592000; SameSite=None; Secure`
    );
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
