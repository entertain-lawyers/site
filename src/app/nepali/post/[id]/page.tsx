import { getWordPressCategories, getWordPressPosts, mapCategoryToType } from '@/lib/wordpress';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { formatBSDate } from '@/lib/nepali-date';
import { sanitizeHtml } from '@/lib/sanitize';
import { Metadata } from 'next';
import { postMetadata } from '@/lib/seo';
import { resolvePostAuthorForDisplay } from '@/lib/post-author';
import { getPublishedNepaliPost } from './validate';
import AuthorBioTrigger from '@/components/author/AuthorBioTrigger';
import { maybeRedirectFromRules } from '@/lib/redirects';
import { extractPdfUrlsFromHtml } from '@/lib/post-pdf';
import { FileText, Eye, Download } from 'lucide-react';
import { resolvePostSubCategory, type WpCategoryLike } from '@/lib/nepali-subcategories';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const wpPost = await getPublishedNepaliPost(id);
  if (!wpPost) {
    await maybeRedirectFromRules(`/nepali/post/${id}`);
    notFound();
  }
  const wpId = wpPost.id;

  return postMetadata({
    title: `${wpPost.title.rendered} - नेपाली`,
    excerpt: wpPost.excerpt?.rendered,
    content: wpPost.content?.rendered,
    canonical: `/nepali/post/${wpId}`,
    image: wpPost._embedded?.['wp:featuredmedia']?.[0]?.source_url,
    publishedTime: wpPost.date,
    modifiedTime: wpPost.modified,
    fallbackDescription: 'Entertain Lawyers मा पूरा लेख पढ्नुहोस्।',
  });
}

const TYPE_TO_ROUTE_SLUG: Record<string, string> = {
  NEPALI_SAMANYA_SAMACHAR: 'samanya-samachar',
  NEPALI_ADALAT_SAMACHAR: 'adalat-samachar',
  NEPALI_MUKHYA_SAMACHAR: 'mukhya-faisla',
  NEPALI_NAJIRHARU: 'najirharu',
  NEPALI_AIN_KANUN: 'ain-kanun',
  NEPALI_BLOG_BICHAR: 'blog-bichar',
};

export default async function NepaliPostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const wpPost = await getPublishedNepaliPost(id);
  if (!wpPost) notFound();

  const embeddedTerms = (wpPost._embedded as { 'wp:term'?: Array<WpCategoryLike[]> } | undefined)?.['wp:term']?.[0];
  let subDef = resolvePostSubCategory(wpPost.categories, [], embeddedTerms);
  let mappedType = mapCategoryToType(wpPost.categories, 'ne');

  if (!subDef && (!embeddedTerms || embeddedTerms.length === 0 || !mappedType.startsWith('NEPALI_'))) {
    const wpCatsRes = await getWordPressCategories({ lang: 'ne', perPage: 100, fields: 'id,name,slug,parent' });
    subDef = resolvePostSubCategory(wpPost.categories, wpCatsRes.data, embeddedTerms);
  }

  if (subDef && !mappedType.startsWith('NEPALI_')) {
    mappedType = subDef.parentType;
  }

  if (!mappedType.startsWith('NEPALI_')) {
    notFound();
  }

  const resolvedAuthor = await resolvePostAuthorForDisplay({ wpPost, lang: 'ne' });

  const post = {
    id: String(wpPost.id),
    title: wpPost.title.rendered,
    content: wpPost.content.rendered,
    type: mappedType,
    createdAt: new Date(wpPost.date),
    author: {
      name: resolvedAuthor.name,
      email: resolvedAuthor.email || '',
      image: resolvedAuthor.image,
      bio: resolvedAuthor.bio,
      website: resolvedAuthor.website,
      role: resolvedAuthor.role || 'EDITOR',
      initials: resolvedAuthor.initials,
    },
    featuredImage: wpPost._embedded?.['wp:featuredmedia']?.[0]?.source_url || null
  };

  const pdfUrls = extractPdfUrlsFromHtml(post.content);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'NEPALI_SAMANYA_SAMACHAR': return 'सामान्य समाचार';
      case 'NEPALI_ADALAT_SAMACHAR': return 'अदालत समाचार';
      case 'NEPALI_MUKHYA_SAMACHAR': return 'मुख्य फैसला';
      case 'NEPALI_NAJIRHARU': return 'नजिरहरु';
      case 'NEPALI_AIN_KANUN': return 'ऐन तथा कानून';
      case 'NEPALI_BLOG_BICHAR': return 'ब्लग, बिचार';
      default: return 'समाचार';
    }
  };

  const wpRelatedResponse = await getWordPressPosts({
    categories: wpPost.categories,
    status: 'publish',
    lang: 'ne',
    perPage: 5,
    embed: true,
    fields: 'id,date,title,categories,_links,_embedded',
  });

  const relatedPosts = wpRelatedResponse.data
    .filter(p => p.id !== wpPost.id)
    .slice(0, 4)
    .map(p => ({
      id: String(p.id),
      title: p.title.rendered,
      type: mapCategoryToType(p.categories, 'ne'),
      createdAt: new Date(p.date),
      featuredImage: p._embedded?.['wp:featuredmedia']?.[0]?.source_url || null,
      url: `/nepali/post/${p.id}`
    }));

  const parentRouteSlug = TYPE_TO_ROUTE_SLUG[post.type];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pb-16 sm:pb-20 pt-4 sm:pt-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-2 sm:mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-16">

        <article className="lg:col-span-2">

        <Link href="/nepali" className="inline-flex items-center text-accent font-bold mb-8 hover:underline font-nepali">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          मुख्य पृष्ठमा फर्कनुहोस्
        </Link>

        {/* Post Header */}
        <header className="mb-10">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            {parentRouteSlug ? (
              <Link
                href={`/nepali/${parentRouteSlug}`}
                className="px-4 py-1.5 bg-accent/10 text-accent dark:bg-accent/20 text-sm font-bold rounded-full font-nepali tracking-wider hover:bg-accent hover:text-white transition-colors"
              >
                {getTypeLabel(post.type)}
              </Link>
            ) : (
              <span className="px-4 py-1.5 bg-accent/10 text-accent dark:bg-accent/20 text-sm font-bold rounded-full font-nepali tracking-wider">
                {getTypeLabel(post.type)}
              </span>
            )}
            {subDef && (
              <Link
                href={`/nepali/${subDef.parentRouteSlug}?sub=${subDef.key}`}
                className="px-3.5 py-1.5 bg-slate-200/80 dark:bg-zinc-800 text-navy dark:text-slate-200 text-sm font-bold rounded-full font-nepali hover:bg-accent hover:text-white transition-colors"
              >
                {subDef.label}
              </Link>
            )}
            <time className="text-text-secondary font-medium font-nepali">
              {formatBSDate(post.createdAt)}
            </time>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-navy dark:text-white leading-tight mb-8 font-nepali">
            {post.title}
          </h1>

          <div className="flex items-center gap-4 py-6 border-y border-black/5 dark:border-white/5">
            <AuthorBioTrigger
              author={post.author}
              size="lg"
              showName={false}
              lang="ne"
            />
            <div>
              <AuthorBioTrigger
                author={post.author}
                showName
                lang="ne"
                nameClassName="text-lg font-bold text-navy dark:text-white font-nepali hover:text-accent"
              >
                <span className="font-bold text-navy dark:text-white text-lg font-nepali hover:text-accent transition-colors cursor-pointer">
                  {post.author.name}
                </span>
              </AuthorBioTrigger>
              <p className="text-sm text-text-secondary font-nepali">
                {post.author.role === 'ADMIN' ? 'प्रशासक' : 'सम्पादक'}
              </p>
            </div>
          </div>
        </header>

        {post.featuredImage && (
          <div className="w-full mb-10 overflow-hidden rounded-2xl shadow-sm border border-black/5 dark:border-white/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.featuredImage} alt={post.title} className="w-full aspect-[1200/630] object-cover object-center" loading="eager" fetchPriority="high" decoding="async" />
          </div>
        )}

        {pdfUrls.length > 0 && (
          <div className="mb-8 rounded-2xl border border-accent/20 bg-accent/[0.04] dark:bg-accent/10 p-5 space-y-3 font-nepali">
            <div className="flex items-center gap-2 text-sm font-bold text-navy dark:text-white">
              <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>कागजात PDF (Document Attachment)</span>
            </div>
            <div className="space-y-2.5">
              {pdfUrls.map((pdfUrl, idx) => (
                <div
                  key={pdfUrl}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/10 p-3.5"
                >
                  <span className="text-sm font-bold text-navy dark:text-white truncate">
                    {pdfUrls.length > 1 ? `दस्तावेज PDF #${idx + 1}` : `${post.title} (PDF)`}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-zinc-800 text-xs font-bold text-navy dark:text-white hover:border-accent hover:text-accent transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>हेर्नुहोस्</span>
                    </a>
                    <a
                      href={pdfUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-accent text-xs font-bold text-white hover:bg-accent-hover transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>डाउनलोड</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Post Content */}
        <div
          className="prose prose-lg sm:prose-xl prose-slate dark:prose-invert max-w-none prose-headings:font-bold prose-headings:text-navy dark:prose-headings:text-white prose-a:text-accent dark:prose-a:text-accent font-nepali prose-p:leading-relaxed"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }}
        />

        {/* About Author */}
        <section aria-labelledby="nepali-author-heading" className="mt-12 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5">
          <h2 id="nepali-author-heading" className="text-xs font-bold uppercase tracking-wider text-text-muted mb-4 font-nepali">
            लेखकको बारेमा
          </h2>
          <div className="flex items-start gap-4">
            <AuthorBioTrigger
              author={post.author}
              size="lg"
              showName={false}
              lang="ne"
            />
            <div className="min-w-0">
              <AuthorBioTrigger
                author={post.author}
                showName
                lang="ne"
                nameClassName="text-lg font-bold text-navy dark:text-white font-nepali hover:text-accent"
              >
                <span className="font-bold text-navy dark:text-white text-lg font-nepali hover:text-accent transition-colors cursor-pointer">
                  {post.author.name}
                </span>
              </AuthorBioTrigger>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary font-nepali">
                {post.author.bio}
              </p>
              {post.author.website && (
                <a
                  href={post.author.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center text-xs font-semibold text-accent hover:underline font-nepali"
                >
                  {post.author.website.replace(/^https?:\/\//, '')} &rarr;
                </a>
              )}
            </div>
          </div>
        </section>
        </article>

        <aside className="lg:col-span-1 space-y-8 font-nepali mt-10 lg:mt-0">
          {relatedPosts.length > 0 && (
            <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-2xl shadow-sm border border-black/5 dark:border-white/5">
              <h3 className="text-xl font-bold text-navy dark:text-white mb-6 border-b border-black/10 dark:border-white/10 pb-4">
                थप {getTypeLabel(post.type)}
              </h3>
              <div className="space-y-4">
                {relatedPosts.map(rp => (
                  <Link key={rp.id} href={rp.url} className="group block flex flex-col gap-3 p-4 -mx-4 rounded-xl hover:bg-slate-50 dark:hover:bg-zinc-900 border border-transparent hover:border-black/5 dark:hover:border-white/5 transition-all focus:outline-none focus:ring-2 focus:ring-accent">
                    {rp.featuredImage && (
                      <div className="w-full aspect-[4/3] rounded-lg overflow-hidden border border-black/5 dark:border-white/10 bg-slate-100 dark:bg-zinc-800">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={rp.featuredImage}
                          alt={rp.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-bold text-red-600 tracking-wider">{getTypeLabel(rp.type)}</span>
                        <span className="text-[10px] text-text-muted">&bull;</span>
                        <span className="text-[10px] text-text-muted font-medium">{formatBSDate(rp.createdAt)}</span>
                      </div>
                      <h4 className="font-bold text-navy dark:text-white group-hover:text-accent transition-colors leading-snug">
                        {rp.title}
                      </h4>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>

      </div>
    </div>
  );
}
