import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { permanentRedirect, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { REDIRECTS_CACHE_TAG } from '@/lib/cache-tags';
import { isRedirectExempt, normalizePath } from '@/lib/redirect-rules';

export interface CachedRedirectRule {
  source: string;
  destination: string;
  statusCode: number;
}

/**
 * Fetches active admin-managed redirect rules from PostgreSQL, cached across
 * requests via Next.js Data Cache (`REDIRECTS_CACHE_TAG`) and deduplicated per
 * render pass with React `cache()`.
 */
export const getCachedActiveRedirects = cache(
  unstable_cache(
    async (): Promise<CachedRedirectRule[]> => {
      try {
        return await prisma.redirect.findMany({
          where: { isActive: true },
          select: {
            source: true,
            destination: true,
            statusCode: true,
          },
        });
      } catch {
        // Offline builds or databases without a migrated Redirect table fail open.
        return [];
      }
    },
    ['active-redirect-rules'],
    { revalidate: 3600, tags: [REDIRECTS_CACHE_TAG] }
  )
);

/**
 * Looks up an active redirect rule matching `pathname` after normalization.
 */
export async function findRedirectRule(
  pathname: string,
  rulesOverride?: CachedRedirectRule[]
): Promise<CachedRedirectRule | null> {
  const pathWithoutQuery = pathname.split(/[?#]/, 1)[0] || '/';
  const normalized = normalizePath(pathWithoutQuery);
  if (isRedirectExempt(normalized)) {
    return null;
  }

  const rules = rulesOverride ?? (await getCachedActiveRedirects());
  return rules.find((rule) => normalizePath(rule.source) === normalized) ?? null;
}

/**
 * Issues a Next.js redirect if an active rule matches `pathname`.
 * Guarded against self-redirect loops for internal paths.
 */
export async function maybeRedirectFromRules(pathname: string): Promise<void> {
  const match = await findRedirectRule(pathname);
  if (!match) return;

  if (match.destination.startsWith('/') && normalizePath(match.destination) === normalizePath(pathname)) {
    return;
  }

  if (match.statusCode === 301 || match.statusCode === 308) {
    permanentRedirect(match.destination);
  }
  redirect(match.destination);
}
