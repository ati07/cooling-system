import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { readStore } from '@/db';
import { resolvePublicCompany } from '@/lib/company-resolver';
import { PublicShell } from '@/components/public/PublicShell';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { company } = await resolvePublicCompany();
  return {
    title: `AC Maintenance & HVAC Technical Blog | ${company.name}`,
    description: `Factual air conditioner maintenance guides, gas refilling procedures, cooling troubleshooting, and buying checklists by ${company.name}.`,
    alternates: { canonical: '/blog/' },
  };
}

export default async function BlogIndexPage() {
  const { company, allActiveCompanies } = await resolvePublicCompany();
  const store = await readStore();
  const posts = store.blogPosts.filter((b) => b.companyId === company.id && b.status === 'published');

  return (
    <PublicShell company={company} allCompanies={allActiveCompanies}>
      <section className="py-14 border-b border-white/8 bg-[#121722]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <p className="text-xs font-medium text-[#22D3EE]">{company.name} · Knowledge Base</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">AC Care &amp; Troubleshooting Guides</h1>
          <p className="text-base text-[#A1AAB8] max-w-2xl">
            Technically reviewed guides covering servicing intervals, split vs window systems, inverter PCB care, and energy optimization.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}/`}
              className="group rounded-xl bg-[#171D29] border border-white/8 hover:border-[#3B82F6]/60 overflow-hidden flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="relative h-44 w-full bg-[#121722]">
                  <Image
                    src={post.featuredImage || '/images/service-deep-cleaning.jpg'}
                    alt={post.title}
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
                <div className="p-6 space-y-2.5">
                  <p className="text-xs text-[#7D8796]">
                    {post.category} · {post.readingMinutes} min read
                  </p>
                  <h2 className="text-lg font-semibold text-white group-hover:text-[#22D3EE] transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-sm text-[#A1AAB8] leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
              </div>
              <div className="px-6 pb-5 pt-3 border-t border-white/8 flex items-center justify-between text-xs text-[#A1AAB8]">
                <span>By {post.authorName}</span>
                <span className="inline-flex items-center gap-1 text-[#3B82F6]">
                  Read Guide <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
