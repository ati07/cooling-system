import type { CompanyRecord } from '@/lib/types';
import { AnalyticsTracker } from './AnalyticsTracker';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export function PublicShell({
  company,
  children,
}: {
  company: CompanyRecord;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <AnalyticsTracker companyId={company.id} />
      <SiteHeader company={company} />
      <main className="flex-1">{children}</main>
      <SiteFooter company={company} />
    </div>
  );
}
