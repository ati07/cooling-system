import type { MetadataRoute } from 'next';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl).replace(
    /\/+$/,
    ''
  );
  const now = new Date();

  const staticRoutes = [
    '',
    '/about/',
    '/services/',
    '/contact/',
    '/book-service/',
    '/faq/',
    '/reviews/',
    '/service-areas/',
    '/ac-repair-charges-lucknow/',
    '/blog/',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1.0 : 0.8,
  }));

  const serviceRoutes = store.services
    .filter((s) => s.companyId === company.id && s.isPublished)
    .map((s) => {
      const slug = s.slug === 'ac-general-servicing' ? 'ac-general-service' : s.slug;
      return {
        url: `${baseUrl}/${slug}/`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.85,
      };
    });

  const seoPageRoutes = store.pages
    .filter((p) => p.companyId === company.id && p.status === 'published' && !p.noindex)
    .map((p) => ({
      url: `${baseUrl}/${p.slug}/`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    }));

  const blogRoutes = store.blogPosts
    .filter((b) => b.companyId === company.id && b.status === 'published')
    .map((b) => ({
      url: `${baseUrl}/blog/${b.slug}/`,
      lastModified: new Date(b.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }));

  const entries = [...staticRoutes, ...serviceRoutes, ...seoPageRoutes, ...blogRoutes];
  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const item of entries) {
    if (!deduped.has(item.url)) {
      deduped.set(item.url, item);
    }
  }
  return Array.from(deduped.values());
}
