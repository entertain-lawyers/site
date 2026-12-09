import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getPublishedNepaliPost } from './validate';
import { maybeRedirectFromRules } from '@/lib/redirects';

/**
 * Resolve existence before the segment's loading.tsx Suspense boundary renders.
 * Once a loading fallback streams, the response status is fixed at 200, so a
 * notFound() thrown later by the page would produce a soft 404.
 */
export default async function NepaliPostLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const wpPost = await getPublishedNepaliPost(id);

  if (!wpPost) {
    await maybeRedirectFromRules(`/nepali/post/${id}`);
    notFound();
  }

  return children;
}
