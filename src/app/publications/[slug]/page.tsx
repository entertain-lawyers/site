import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, FileText } from 'lucide-react';
import { extractFirstImage } from '@/lib/media/extract-first-image';
import { sanitizeHtml } from '@/lib/sanitize';
import { Metadata } from 'next';
import { cache } from 'react';
import AuthorBioTrigger from '@/components/author/AuthorBioTrigger';
import { maybeRedirectFromRules } from '@/lib/redirects';

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const publications = await prisma.publication.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true },
    });
    return publications.map((pub) => ({ slug: pub.slug }));
  } catch {
    return [];
  }
}

const getCachedPublication = cache(async (slug: string) => {
  return prisma.publication.findUnique({
    where: { slug },
    include: {
      User: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          bio: true,
          role: true,
          website: true,
        },
      },
    },
  });
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pub = await getCachedPublication(slug);

  if (!pub || pub.status !== 'PUBLISHED') {
    await maybeRedirectFromRules(`/publications/${slug}`);
    notFound();
  }

  return {
    title: `${pub.metaTitle || pub.title}`,
    description: pub.metaDesc || pub.description || `Publication by Entertain Lawyers`,
    alternates: { canonical: `/publications/${slug}` },
  };
}

export default async function PublicationDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pub = await getCachedPublication(slug);

  if (!pub || pub.status !== 'PUBLISHED') {
    await maybeRedirectFromRules(`/publications/${slug}`);
    notFound();
  }

  const coverImage = pub.coverImage || extractFirstImage(pub.content);

  const pubAuthor = {
    name: pub.User?.name || 'Entertain Lawyers',
    email: pub.User?.email || null,
    image: pub.User?.image || '/logo.jpg',
    bio: pub.User?.bio || 'Entertain Lawyers publishes legal research, monographs, and academic publications for the legal community of Nepal.',
    role: pub.User?.role ? (pub.User.role === 'ADMIN' ? 'Administrator' : pub.User.role === 'EDITOR' ? 'Editor' : 'Author') : 'Publication Author',
    website: pub.User?.website || null,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 py-16 lg:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-950 rounded-3xl shadow-sm border border-black/5 dark:border-white/5 overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            {/* Cover Image Section */}
            <div className="w-full lg:w-1/3 bg-slate-100 dark:bg-zinc-900 border-b lg:border-b-0 lg:border-r border-border p-8 md:p-12 flex flex-col items-center justify-center">
               {coverImage ? (
                 <div className="w-full max-w-[280px] aspect-[3/4] rounded-xl overflow-hidden shadow-2xl relative ring-1 ring-black/10 dark:ring-white/10">
                   {/* eslint-disable-next-line @next/next/no-img-element */}
                   <img src={coverImage} alt={pub.title} className="w-full h-full object-cover" loading="eager" fetchPriority="high" decoding="async" />
                 </div>
               ) : (
                 <div className="w-full max-w-[280px] aspect-[3/4] rounded-xl bg-surface-alt flex flex-col items-center justify-center text-text-muted border-2 border-dashed border-border">
                   <BookOpen className="w-16 h-16 mb-4" />
                   <span className="font-bold uppercase tracking-wider text-sm">No Cover</span>
                 </div>
               )}
            </div>

            {/* Content Section */}
            <div className="w-full lg:w-2/3 p-8 md:p-12 flex flex-col">
               <div className="mb-6 flex flex-wrap items-center gap-4 text-sm font-bold text-text-muted uppercase tracking-wider">
                 <span className="bg-accent/10 text-accent px-3 py-1 rounded-md border border-accent/20">
                   Publication
                 </span>
                 {pub.publishDate && (
                   <span>
                     {new Date(pub.publishDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                   </span>
                 )}
                 <div className="flex items-center gap-2">
                   <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Author:</span>
                   <AuthorBioTrigger author={pubAuthor} size="sm" showName />
                 </div>
               </div>

               <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-navy dark:text-white leading-tight mb-8">
                 {pub.title}
               </h1>

               {pub.description && (
                 <p className="text-lg text-text-secondary leading-relaxed font-medium mb-10 pb-10 border-b border-border">
                   {pub.description}
                 </p>
               )}

               {pub.content && (
                 <div
                   className="prose prose-lg dark:prose-invert max-w-none prose-headings:font-bold prose-a:text-accent hover:prose-a:text-accent-dark mb-12"
                   dangerouslySetInnerHTML={{ __html: sanitizeHtml(pub.content) }}
                 />
               )}

               {/* About Author */}
               <section aria-labelledby="pub-author-heading" className="mt-8 mb-8 p-5 sm:p-6 rounded-2xl bg-surface border border-border">
                 <h2 id="pub-author-heading" className="text-xs font-bold uppercase tracking-wider text-text-muted mb-4">
                   About Author
                 </h2>
                 <div className="flex items-start gap-4">
                   <AuthorBioTrigger author={pubAuthor} size="lg" showName={false} />
                   <div className="min-w-0 flex-1">
                     <div className="flex flex-wrap items-center gap-2">
                       <AuthorBioTrigger
                         author={pubAuthor}
                         showName
                         nameClassName="text-base sm:text-lg font-bold text-navy dark:text-white hover:text-accent"
                       >
                         <span className="font-bold text-navy dark:text-white text-base sm:text-lg hover:text-accent transition-colors cursor-pointer">
                           {pubAuthor.name}
                         </span>
                       </AuthorBioTrigger>
                       <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-accent/10 text-accent">
                         {pubAuthor.role}
                       </span>
                     </div>
                     <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                       {pubAuthor.bio}
                     </p>
                     {pubAuthor.website && (
                       <a
                         href={pubAuthor.website}
                         target="_blank"
                         rel="noopener noreferrer"
                         className="mt-2 inline-flex items-center text-xs font-semibold text-accent hover:underline"
                       >
                         {pubAuthor.website.replace(/^https?:\/\//, '')} &rarr;
                       </a>
                     )}
                   </div>
                 </div>
               </section>

               <div className="mt-auto pt-8 flex flex-col sm:flex-row items-center gap-4">
                 {pub.documentId ? (
                   <Link
                     href={`/read/${pub.id}`}
                     className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-accent hover:bg-accent-hover text-white font-bold rounded-xl transition-all shadow-[0_4px_15px_rgba(var(--color-accent),0.3)] hover:shadow-[0_6px_20px_rgba(var(--color-accent),0.4)] hover:-translate-y-0.5"
                   >
                     <FileText className="w-5 h-5" />
                     Read Document
                   </Link>
                 ) : (
                   <div className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 bg-surface-alt text-text-muted font-bold rounded-xl border border-border cursor-not-allowed">
                     <FileText className="w-5 h-5" />
                     Document Unavailable
                   </div>
                 )}
                 <Link href="/publications" className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-navy dark:text-white font-bold rounded-xl border border-border hover:border-accent hover:text-accent hover:bg-accent/5 transition-colors">
                   Back to Library
                 </Link>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
