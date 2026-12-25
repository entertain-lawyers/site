import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import NewPostClient from '@/app/admin/posts/new/NewPostClient';
import { getWordPressWriteBlock, hasWordPressCredentials } from '@/lib/wordpress';
import { listLocalAuthorsWithStatus } from '@/lib/content-authors';
import type { PostType } from '@/lib/post-preview';
import { getSubCategoryDef, isValidSubCategoryForType } from '@/lib/nepali-subcategories';

const ALLOWED_NEPALI_TYPES: ReadonlySet<PostType> = new Set([
  'NEPALI_SAMANYA_SAMACHAR',
  'NEPALI_ADALAT_SAMACHAR',
  'NEPALI_MUKHYA_SAMACHAR',
  'NEPALI_NAJIRHARU',
  'NEPALI_BLOG_BICHAR',
]);

export default async function NewNepaliPostPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; sub?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const { type, sub } = await searchParams;
  const subDef = getSubCategoryDef(sub);

  const defaultType = ALLOWED_NEPALI_TYPES.has(type as PostType)
    ? (type as PostType)
    : subDef
      ? subDef.parentType
      : 'NEPALI_SAMANYA_SAMACHAR';

  const defaultSubCategory =
    subDef && isValidSubCategoryForType(subDef.key, defaultType) ? subDef.key : undefined;

  const { authors, authorMappingAvailable } = await listLocalAuthorsWithStatus();

  return (
    <NewPostClient
      defaultLang="ne"
      defaultType={defaultType}
      defaultSubCategory={defaultSubCategory}
      nepaliOnly={true}
      backHref={
        defaultSubCategory && subDef
          ? `/admin/nepali/posts?category=${subDef.parentWpCategoryId}&sub=${defaultSubCategory}`
          : '/admin/nepali/posts'
      }
      editBasePath="/admin/nepali/posts"
      canSave={hasWordPressCredentials('ne')}
      uploadBlockedReasons={{
        en: getWordPressWriteBlock('en'),
        ne: getWordPressWriteBlock('ne'),
      }}
      authors={authors}
      authorMappingAvailable={authorMappingAvailable}
      defaultAuthorId={session.user.id}
    />
  );
}
