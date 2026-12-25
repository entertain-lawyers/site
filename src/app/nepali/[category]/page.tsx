import { getWordPressPosts } from '@/lib/wordpress';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { formatBSDate } from '@/lib/nepali-date';
import { PostType } from '@prisma/client';
import { batchResolvePostAuthorsForDisplay } from '@/lib/post-author';
import AuthorBioTrigger from '@/components/author/AuthorBioTrigger';
import { maybeRedirectFromRules } from '@/lib/redirects';
import { prisma } from '@/lib/prisma';
import { isMissingTableError } from '@/lib/prisma-errors';
import ActsAndLawsClient, { type ActItem } from '@/components/acts/ActsAndLawsClient';

export const revalidate = 3600;

const CATEGORY_MAP: Record<string, { type: PostType, title: string, icon: string, description: string }> = {
  'samanya-samachar': { type: 'NEPALI_SAMANYA_SAMACHAR', title: 'सामान्य समाचार', icon: '📰', description: 'दैनिक र सामान्य समाचारहरू' },
  'adalat-samachar': { type: 'NEPALI_ADALAT_SAMACHAR', title: 'अदालत समाचार', icon: '⚖️', description: 'विभिन्न अदालतका महत्वपूर्ण निर्णय तथा समाचार' },
  'mukhya-faisla': { type: 'NEPALI_MUKHYA_SAMACHAR', title: 'मुख्य फैसला', icon: '🔥', description: 'आजका प्रमुख र विशेष समाचारहरू' },
  'najirharu': { type: 'NEPALI_NAJIRHARU', title: 'नजिरहरु', icon: '📚', description: 'सर्वोच्च अदालतका स्थापित नजिरहरू' },
  'ain-kanun': { type: 'NEPALI_AIN_KANUN', title: 'ऐन तथा कानून', icon: '📜', description: 'नेपालका प्रचलित ऐन र कानूनहरू' },
  'blog-bichar': { type: 'NEPALI_BLOG_BICHAR', title: 'ब्लग, बिचार, अन्य', icon: '✍️', description: 'विभिन्न लेखकका लेख, विचार, र अन्य' },
};

export function generateStaticParams() {
  return Object.keys(CATEGORY_MAP).map((category) => ({ category }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const categoryInfo = CATEGORY_MAP[category];
  if (!categoryInfo) return { title: 'Not Found' };

  return {
    title: `${categoryInfo.title} - नेपाली`,
    description: categoryInfo.description,
    alternates: { canonical: `/nepali/${category}` },
  };
}

export default async function NepaliCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const categoryInfo = CATEGORY_MAP[category];

  if (!categoryInfo) {
    await maybeRedirectFromRules(`/nepali/${category}`);
    notFound();
  }

  if (category === 'ain-kanun') {
    let acts: ActItem[] = [];
    try {
      acts = await prisma.actLaw.findMany({
        where: {
          status: 'PUBLISHED',
          category: { startsWith: 'NE_' },
        },
        orderBy: { title: 'asc' },
        select: {
          id: true,
          title: true,
          titleEn: true,
          slug: true,
          category: true,
          description: true,
          documentUrl: true,
          fileSize: true,
          publishDate: true,
          status: true,
        },
      });
    } catch (error) {
      if (!isMissingTableError(error)) {
        console.error('[nepali/ain-kanun] Database error:', error);
      }
    }

    return <ActsAndLawsClient initialActs={acts} lang="ne" />;
  }

  const categoryMapToWp: Record<PostType, number[]> = {
    NEPALI_SAMANYA_SAMACHAR: [58, 65, 66],
    NEPALI_ADALAT_SAMACHAR: [56, 68, 55, 69],
    NEPALI_MUKHYA_SAMACHAR: [58, 63],
    NEPALI_NAJIRHARU: [57, 79],
    NEPALI_AIN_KANUN: [64],
    NEPALI_BLOG_BICHAR: [61, 60],
    NEWS: [], BLOG: [], FACT: [], OPINION: []
  };
  const wpCats = categoryMapToWp[categoryInfo.type];

  const wpRes = await getWordPressPosts({
    categories: wpCats,
    status: 'publish',
    lang: 'ne',
    perPage: 20,
    embed: true,
    fields: 'id,date,title,categories,_links,_embedded',
  });
  const resolvedAuthors = await batchResolvePostAuthorsForDisplay({ posts: wpRes.data, lang: 'ne' });

  const posts = wpRes.data.map((p) => {
    const authorInfo = resolvedAuthors.get(String(p.id));
    return {
      id: String(p.id),
      title: p.title.rendered,
      createdAt: new Date(p.date),
      author: {
        name: authorInfo?.name || 'सम्पादक',
        image: authorInfo?.image || null,
        bio: authorInfo?.bio || null,
        role: authorInfo?.role || null,
        website: authorInfo?.website || null,
        initials: authorInfo?.initials || 'सम्पा',
      },
      featuredImage: p._embedded?.['wp:featuredmedia']?.[0]?.source_url || null,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pb-20">
      {/* Header */}
      <section className="bg-white dark:bg-zinc-900 border-b border-black/5 dark:border-white/5 pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 dark:bg-accent/20 text-4xl mb-6">
            {categoryInfo.icon}
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-navy dark:text-white tracking-tight mb-4 font-nepali">
            {categoryInfo.title}
          </h1>
          <p className="max-w-2xl mx-auto text-lg text-text-secondary font-medium font-nepali">
            {categoryInfo.description}
          </p>
        </div>
      </section>

      {/* Posts Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <Link href="/nepali" className="inline-flex items-center text-accent dark:text-accent font-bold mb-8 hover:underline font-nepali">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          मुख्य पृष्ठमा फर्कनुहोस्
        </Link>

        {posts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post) => (
              <article key={post.id} className="group relative bg-white dark:bg-zinc-900 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-black/5 dark:border-white/5 flex flex-col h-full">
                <div className="relative h-56 w-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 dark:from-zinc-800 dark:to-zinc-900 flex items-center justify-center">
                  {post.featuredImage ? (
                    <Image
                      src={post.featuredImage}
                      alt={post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-6xl text-black/5 dark:text-white/5 font-serif italic">EL</span>
                  )}
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-xl font-bold text-navy dark:text-white mb-3 line-clamp-2 group-hover:text-accent dark:group-hover:text-accent transition-colors font-nepali">
                    <Link href={`/nepali/post/${post.id}`} className="focus:outline-none">
                      <span className="absolute inset-0" aria-hidden="true" />
                      {post.title}
                    </Link>
                  </h3>
                  <div className="mt-auto pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-sm text-text-muted gap-3">
                    <AuthorBioTrigger author={post.author} size="xs" showName lang="ne" />
                    <time className="font-medium font-nepali shrink-0">{formatBSDate(post.createdAt)}</time>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-zinc-800 mb-4">
              <svg className="w-8 h-8 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9.5a2.5 2.5 0 00-2.5-2.5H14" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-navy dark:text-white font-nepali mb-2">कुनै पनि सामग्री भेटिएन</h3>
            <p className="text-text-secondary font-nepali">यस वर्गमा हालसम्म कुनै पनि सामग्री प्रकाशित भएको छैन।</p>
          </div>
        )}
      </section>
    </div>
  );
}
