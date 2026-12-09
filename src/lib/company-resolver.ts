import { readStore } from '@/db';
import type { CompanyRecord } from '@/lib/types';

export async function resolvePublicCompany(): Promise<{ company: CompanyRecord }> {
  const store = await readStore();
  const activeCompanies = store.companies.filter((c) => c.isActive);
  const company =
    activeCompanies.find((c) => c.isDefault) || activeCompanies[0] || store.companies[0];
  return { company };
}
