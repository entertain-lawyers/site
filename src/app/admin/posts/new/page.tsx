import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import NewPostClient from './NewPostClient';
import { getWordPressWriteBlock, hasWordPressCredentials } from '@/lib/wordpress';
import { listLocalAuthorsWithStatus } from '@/lib/content-authors';
import type { PostType } from '@/lib/post-preview';
import { getSubCategoryDef, isValidSubCategoryForType } from '@/lib/nepali-subcategories';

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; type?: string; sub?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const { lang, type, sub } = await searchParams;
  const subDef = getSubCategoryDef(sub);
  const resolvedDefaultLang = subDef || type?.startsWith('NEPALI_') || lang === 'ne' ? 'ne' : 'en';
  const defaultType = (type as PostType | undefined) ?? subDef?.parentType;
  const defaultSubCategory =
    subDef && (!defaultType || isValidSubCategoryForType(subDef.key, defaultType))
      ? subDef.key
      : undefined;

  const { authors, authorMappingAvailable } = await listLocalAuthorsWithStatus();

  return (
    <NewPostClient
      defaultLang={resolvedDefaultLang}
      defaultType={defaultType}
      defaultSubCategory={defaultSubCategory}
      canSave={hasWordPressCredentials('en') || hasWordPressCredentials('ne')}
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
