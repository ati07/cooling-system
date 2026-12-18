import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth';
import { AdminWorkspace, type AdminTabKey } from '@/components/admin/AdminWorkspace';

export const dynamic = 'force-dynamic';

const VALID_SECTIONS = new Set<AdminTabKey>([
  'overview',
  'live-visitors',
  'visitor-map',
  'activity-logs',
  'reports',
  'companies',
  'seo',
  'keywords',
  'search-console',
  'services',
  'brands',
  'locations',
  'blog',
  'faqs',
  'leads',
  'communications',
  'users',
  'system',
]);

export default async function AdminCatchAllPage({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/admin/login');
  }

  const { section } = await params;
  const rawTab = (section?.[0] || 'overview') as AdminTabKey;
  const initialSection: AdminTabKey = VALID_SECTIONS.has(rawTab) ? rawTab : 'overview';

  const googleMapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';

  return (
    <div data-theme="dark-blue">
      <AdminWorkspace initialSection={initialSection} googleMapsApiKey={googleMapsApiKey} />
    </div>
  );
}
