import type { MetadataRoute } from 'next';
import { TENANT } from '@/config/tenant.config';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl).replace(
    /\/+$/,
    ''
  );
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
