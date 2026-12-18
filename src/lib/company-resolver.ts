import { readStore } from '@/db';
import { TENANT } from '@/config/tenant.config';
import type { CompanyRecord } from '@/lib/types';

export async function resolvePublicCompany(): Promise<{ company: CompanyRecord }> {
  const store = await readStore();
  const company =
    store.companies.find((c) => c.id === TENANT.companyId && c.isActive) ||
    store.companies.find((c) => c.isDefault && c.isActive) ||
    store.companies.find((c) => c.isActive) ||
    store.companies[0];
  return { company };
}
