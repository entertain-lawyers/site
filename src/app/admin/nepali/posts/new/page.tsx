import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import NewPostClient from '@/app/admin/posts/new/NewPostClient';
import { getWordPressWriteBlock, hasWordPressCredentials } from '@/lib/wordpress';
import { listLocalAuthorsWithStatus } from '@/lib/content-authors';
import type { PostType } from '@/lib/post-preview';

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
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const { type } = await searchParams;
  const defaultType = ALLOWED_NEPALI_TYPES.has(type as PostType)
    ? (type as PostType)
    : 'NEPALI_SAMANYA_SAMACHAR';

  const { authors, authorMappingAvailable } = await listLocalAuthorsWithStatus();

  return (
    <NewPostClient
      defaultLang="ne"
      defaultType={defaultType}
      nepaliOnly={true}
      backHref="/admin/nepali/posts"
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
