import { headers } from 'next/headers';
import type { MetadataRoute } from 'next';
import { TENANT } from '@/config/tenant.config';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const headersList = await headers();
  const host = headersList.get('host') ?? '';

  // Block the Vercel deployment URL — only airzento.in should be indexed
  if (host.includes('vercel.app')) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${TENANT.siteUrl}/sitemap.xml`,
  };
}
