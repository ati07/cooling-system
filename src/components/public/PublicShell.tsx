import type { CompanyRecord } from '@/lib/types';
import { AnalyticsTracker } from './AnalyticsTracker';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export function PublicShell({
  company,
  allCompanies,
  children,
}: {
  company: CompanyRecord;
  allCompanies: CompanyRecord[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-white">
      <AnalyticsTracker companyId={company.id} />
      <SiteHeader company={company} />
      <main className="flex-1">{children}</main>
      <SiteFooter company={company} allCompanies={allCompanies} />
    </div>
  );
}
