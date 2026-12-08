import { cookies, headers } from 'next/headers';
import { readStore } from '@/db';
import type { CompanyRecord } from '@/lib/types';

export const ACTIVE_COMPANY_COOKIE = 'climacare_company';

export async function resolvePublicCompany(explicitSlug?: string | null): Promise<{
  company: CompanyRecord;
  allActiveCompanies: CompanyRecord[];
}> {
  const store = await readStore();
  const activeCompanies = store.companies.filter((c) => c.isActive);
  const fallback =
    activeCompanies.find((c) => c.isDefault) || activeCompanies[0] || store.companies[0];

  if (explicitSlug) {
    const match = activeCompanies.find((c) => c.slug === explicitSlug || c.id === explicitSlug);
    if (match) return { company: match, allActiveCompanies: activeCompanies };
  }

  const cookieStore = await cookies();
  const cookieSlug = cookieStore.get(ACTIVE_COMPANY_COOKIE)?.value;
  if (cookieSlug) {
    const match = activeCompanies.find((c) => c.slug === cookieSlug || c.id === cookieSlug);
    if (match) return { company: match, allActiveCompanies: activeCompanies };
  }

  const headerList = await headers();
  const host = (headerList.get('host') || '').split(':')[0].toLowerCase();
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    const domainMatch = activeCompanies.find((c) =>
      c.domains.some((d) => d.toLowerCase() === host)
    );
    if (domainMatch) return { company: domainMatch, allActiveCompanies: activeCompanies };
  }

  return { company: fallback, allActiveCompanies: activeCompanies };
}
