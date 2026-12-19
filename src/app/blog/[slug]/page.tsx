import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import { ArrowLeft } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';
import { HeroCtaRow } from '@/components/public/TrackedCta';
import { JsonLdScript } from '@/components/public/JsonLdScript';
import { TENANT } from '@/config/tenant.config';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const post = store.blogPosts.find(
    (b) => b.companyId === company.id && b.slug === slug && b.status === 'published'
  );
  if (!post) return { title: 'Article Not Found' };
  return {
    title: post.seoTitle,
    description: post.metaDescription,
    alternates: { canonical: `/blog/${post.slug}/` },
    openGraph: {
      title: post.seoTitle,
      description: post.metaDescription,
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { company } = await resolvePublicCompany();
  const store = await readStore();
  const post = store.blogPosts.find(
    (b) => b.companyId === company.id && b.slug === slug && b.status === 'published'
  );
  if (!post) notFound();

  const related = store.blogPosts
    .filter((b) => b.companyId === company.id && b.status === 'published' && b.slug !== post.slug)
    .slice(0, 3);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || TENANT.siteUrl;
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: post.authorName },
    publisher: { '@type': 'Organization', name: company.name },
    mainEntityOfPage: `${siteUrl.replace(/\/+$/, '')}/blog/${post.slug}/`,
  };

  return (
    <PublicShell company={company}>
      <JsonLdScript schemas={[articleSchema]} />
      <article className="py-12 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <Link
            href="/blog/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to All Articles</span>
          </Link>

          <header className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)]">
              {post.category} · {post.readingMinutes} min read · Updated{' '}
              {post.updatedAt.slice(0, 10)}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] text-balance">
              {post.title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Written by <span className="text-[var(--text-primary)]">{post.authorName}</span> · Reviewed by{' '}
              <span className="text-[var(--text-primary)]">{post.reviewerName}</span>
            </p>
          </header>

          <div className="relative h-64 sm:h-80 w-full rounded-xl overflow-hidden border border-[var(--border-strong)]">
            <Image
              src={post.featuredImage || '/images/service-deep-cleaning.jpg'}
              alt={post.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 896px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>

          <div className="prose prose-theme max-w-none prose-headings:font-semibold prose-headings:text-[var(--text-primary)] prose-a:text-[var(--accent-secondary)] prose-p:text-[var(--text-secondary)] prose-li:text-[var(--text-secondary)] prose-ul:list-disc prose-ul:pl-5 prose-strong:text-[var(--text-primary)]">
            <Markdown>{post.contentMarkdown}</Markdown>
          </div>

          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Need an On-Site HVAC Check?</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Book a technician visit or speak directly with {company.name} dispatch in {company.city}.
            </p>
            <HeroCtaRow company={company} pageUrl={`/blog/${post.slug}/`} />
          </div>

          {related.length > 0 && (
            <section className="pt-8 border-t border-[var(--border-subtle)] space-y-5">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Related Guides</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/blog/${r.slug}/`}
                    className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] theme-card hover:border-[var(--accent-primary)]/60 p-4 space-y-2 transition-colors"
                  >
                    <p className="text-xs text-[var(--text-muted)]">{r.category}</p>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{r.title}</h3>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </PublicShell>
  );
}
