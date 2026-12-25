import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import EditPostClient from '@/app/admin/posts/[id]/edit/EditPostClient';
import { Role } from '@prisma/client';
import Link from 'next/link';
import {
  getWordPressAuthor,
  getWordPressCategories,
  getWordPressMediaById,
  getWordPressPostById,
  getWordPressWriteBlock,
  hasWordPressCredentials,
  mapCategoryToType,
  parseWordPressPostId,
} from '@/lib/wordpress';
import { listLocalAuthorsWithStatus } from '@/lib/content-authors';
import { toFeaturedImageSelection, toWordPressMediaItem, type FeaturedImageSelection } from '@/lib/wordpress-media';
import { resolvePostSubCategory, type WpCategoryLike } from '@/lib/nepali-subcategories';

export default async function AdminEditPostView({
  id,
  lang,
  nepaliOnly = false,
  backHref,
}: {
  id: string;
  lang: 'en' | 'ne';
  nepaliOnly?: boolean;
  backHref?: string;
}) {
  const session = await auth();

  if (!session?.user?.id || (session.user.role !== Role.ADMIN && session.user.role !== Role.EDITOR)) {
    redirect('/');
  }

  const listPath = backHref ?? (nepaliOnly ? '/admin/nepali/posts' : '/admin/posts');
  const wpId = parseWordPressPostId(id);
  if (!wpId) {
    redirect(listPath);
  }

  let wpPost;
  try {
    wpPost = await getWordPressPostById(wpId, lang, { authenticated: hasWordPressCredentials(lang) });
  } catch (error) {
    console.error(`[${listPath}/${wpId}/edit] WordPress request failed`, error);
    return (
      <div className="p-6 lg:p-10 max-w-3xl">
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <h1 className="text-lg font-bold">WordPress could not be reached</h1>
          <p className="mt-2 text-sm">
            Post #{wpId} could not be loaded, so it cannot be edited right now. Nothing has been changed. Try again in a moment.
          </p>
          <Link href={listPath} className="mt-4 inline-block text-sm font-semibold underline">
            Back to posts
          </Link>
        </div>
      </div>
    );
  }

  if (!wpPost) {
    redirect(listPath);
  }

  const featuredMediaId = wpPost.featured_media ?? 0;
  let featuredImage: FeaturedImageSelection | null = null;
  if (featuredMediaId > 0) {
    try {
      const media = await getWordPressMediaById(featuredMediaId, lang, { authenticated: hasWordPressCredentials(lang) });
      featuredImage = media
        ? toFeaturedImageSelection(toWordPressMediaItem(media), lang)
        : { id: featuredMediaId, lang, url: null, thumbnailUrl: null, title: `Image #${featuredMediaId}` };
    } catch (error) {
      console.error(`[${listPath}/${wpId}/edit] featured media ${featuredMediaId} lookup failed`, error);
      featuredImage = { id: featuredMediaId, lang, url: null, thumbnailUrl: null, title: `Image #${featuredMediaId}` };
    }
  }

  const embeddedTerms = (wpPost._embedded as { 'wp:term'?: Array<WpCategoryLike[]> } | undefined)?.['wp:term']?.[0];
  let subDef = lang === 'ne' ? resolvePostSubCategory(wpPost.categories, [], embeddedTerms) : null;
  let mappedType = mapCategoryToType(wpPost.categories, lang);

  if (lang === 'ne' && !subDef) {
    try {
      const wpCatsRes = await getWordPressCategories({
        lang: 'ne',
        perPage: 100,
        fields: 'id,name,slug,parent',
        revalidate: 0,
        authenticated: hasWordPressCredentials('ne'),
      });
      subDef = resolvePostSubCategory(wpPost.categories, wpCatsRes.data, embeddedTerms);
    } catch {
      subDef = null;
    }
  }

  if (subDef && mappedType === 'UNKNOWN') {
    mappedType = subDef.parentType;
  }

  const mappedPost = {
    id: String(wpPost.id),
    title: wpPost.title.rendered,
    content: wpPost.content.rendered,
    type: mappedType,
    subCategory: subDef?.key ?? '',
    status: wpPost.status === 'publish' ? 'PUBLISHED' : 'DRAFT',
    lang,
    categories: wpPost.categories ?? [],
    featuredMediaId,
    featuredImage,
  };

  const { authors, authorMappingAvailable } = await listLocalAuthorsWithStatus();
  const currentAuthorUserId =
    authors.find(
      (author) => (lang === 'ne' ? author.wpAuthorIdNe : author.wpAuthorIdEn) === wpPost.author
    )?.id ?? '';
  let currentWpAuthorName: string | null = null;
  if (!currentAuthorUserId) {
    try {
      currentWpAuthorName = (await getWordPressAuthor(wpPost.author, lang))?.name ?? null;
    } catch {
      currentWpAuthorName = null;
    }
  }

  return (
    <div className="min-h-screen bg-transparent">
      <EditPostClient
        key={mappedPost.id}
        post={{ ...mappedPost, currentAuthorUserId, currentWpAuthorName }}
        authors={authors}
        authorMappingAvailable={authorMappingAvailable}
        canSave={hasWordPressCredentials(lang)}
        uploadBlockedReason={getWordPressWriteBlock(lang)}
        nepaliOnly={nepaliOnly}
        backHref={backHref}
      />
    </div>
  );
}
