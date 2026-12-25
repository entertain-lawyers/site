import { auth } from '@/lib/auth';
import {
  getWordPressPosts,
  getWordPressCategories,
  mapCategoryToType,
  getWordPressBaseUrl,
  hasWordPressCredentials,
  WordPressApiError,
} from '@/lib/wordpress';
import { redirect } from 'next/navigation';
import { randomUUID } from 'crypto';
import Link from 'next/link';
import { sanitizeHtml } from '@/lib/sanitize';
import PostsTableClient, { type AdminPostRow } from '@/app/admin/posts/PostsTableClient';
import { MotionButton } from '@/components/motion/primitives';
import { batchResolvePostAuthorsForDisplay } from '@/lib/post-author';
import { ArrowLeft, Scroll } from 'lucide-react';
import {
  findWpCategoryForSubKey,
  getSubCategoriesForType,
  getSubCategoryDef,
  getSubCategoryWpIdsForType,
  resolvePostSubCategory,
  type WpCategoryLike,
} from '@/lib/nepali-subcategories';

const PER_PAGE = 20;

const NEPALI_QUICK_FILTERS = [
  { label: 'सबै (All)', category: undefined, categories: undefined, newType: undefined },
  { label: 'सामान्य समाचार', category: 58, categories: [58, 65, 66], newType: 'NEPALI_SAMANYA_SAMACHAR' },
  { label: 'अदालत समाचार', category: 56, categories: [56, 68, 55, 69], newType: 'NEPALI_ADALAT_SAMACHAR' },
  { label: 'मुख्य फैसला', category: 63, categories: [58, 63], newType: 'NEPALI_MUKHYA_SAMACHAR' },
  { label: 'नजिरहरु', category: 57, categories: [57, 79], newType: 'NEPALI_NAJIRHARU' },
  { label: 'ब्लग, बिचार, अन्य', category: 61, categories: [61, 60], newType: 'NEPALI_BLOG_BICHAR' },
] as const;

function credentialHint(lang: 'en' | 'ne'): string {
  return lang === 'ne'
    ? 'Nepali credentials (WP_NEPALI_AUTH_HEADER, or WP_NEPALI_AUTH_USERNAME + WP_NEPALI_AUTH_APP_PASSWORD)'
    : 'WordPress credentials (WP_AUTH_HEADER, or WP_AUTH_USERNAME + WP_AUTH_APP_PASSWORD)';
}

function describeWordPressError(error: unknown, lang: 'en' | 'ne'): string {
  if (error instanceof WordPressApiError) {
    if (error.status === 401 || error.status === 403) {
      return `WordPress rejected the request. Drafts and trash need the ${credentialHint(lang)} configured on the server.`;
    }
    if (error.status === 404) {
      return 'The WordPress REST endpoint was not found. Check WP_ENGLISH_URL and WP_NEPALI_URL.';
    }
    if (error.status) {
      return `WordPress returned an error (HTTP ${error.status}).`;
    }
  }
  const message = error instanceof Error ? error.message : '';
  if (/invalid url|failed to parse url/i.test(message)) {
    return 'The WordPress URL is invalid. Check WP_ENGLISH_URL and WP_NEPALI_URL.';
  }
  if (/timed out|aborted/i.test(message)) {
    return 'WordPress did not respond in time. Try again in a moment.';
  }
  return 'WordPress could not be reached. Try again in a moment.';
}

async function getStatusCounts(lang: 'en' | 'ne', search?: string, categories?: number[], hasWpAuth = false) {
  const base = {
    lang,
    perPage: 1,
    page: 1,
    embed: false as const,
    fields: 'id',
    search,
    categories,
    throwOnError: true,
  };
  const settled = await Promise.allSettled([
    getWordPressPosts({ ...base }),
    getWordPressPosts({ ...base, status: 'publish' }),
    hasWpAuth ? getWordPressPosts({ ...base, status: 'draft', authenticated: true }) : Promise.resolve({ total: undefined }),
    hasWpAuth ? getWordPressPosts({ ...base, status: 'trash', authenticated: true }) : Promise.resolve({ total: undefined }),
  ]);
  const totalAt = (index: number) => {
    const result = settled[index];
    return result.status === 'fulfilled' ? (result.value as { total?: number }).total : undefined;
  };
  return {
    all: totalAt(0),
    published: totalAt(1),
    drafts: hasWpAuth ? totalAt(2) : undefined,
    trashed: hasWpAuth ? totalAt(3) : undefined,
    failed: settled.slice(0, 2).some((result) => result.status === 'rejected'),
  };
}

export default async function AdminPostsDirectory({
  lang,
  status,
  search,
  category,
  sub,
  page,
  mode = 'default',
}: {
  lang: 'en' | 'ne';
  status: string;
  search?: string;
  category?: number;
  sub?: string;
  page: number;
  mode?: 'default' | 'nepali';
}) {
  const session = await auth();

  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const isNepaliPortal = mode === 'nepali';
  const basePath = isNepaliPortal ? '/admin/nepali/posts' : '/admin/posts';
  const activeSubDef = isNepaliPortal ? getSubCategoryDef(sub) : null;
  const effectiveCategory = category ?? activeSubDef?.parentWpCategoryId;
  const activeQuickFilter = isNepaliPortal
    ? NEPALI_QUICK_FILTERS.find((f) => f.category === effectiveCategory)
    : undefined;
  const hasWpAuth = hasWordPressCredentials(lang);

  const categoryOutcome = await getWordPressCategories({
    lang,
    perPage: 100,
    fields: 'id,name,slug,parent',
    ...(isNepaliPortal ? { revalidate: 0, authenticated: hasWpAuth } : {}),
    throwOnError: true,
  })
    .then((value) => ({ ok: true as const, value }))
    .catch((error) => ({ ok: false as const, error }));

  const categoryResult = categoryOutcome.ok
    ? categoryOutcome.value
    : { data: [] as Array<{ id: number; name: string; slug?: string; parent?: number }> };

  let resolvedCategories: number[] | undefined;
  let missingSubCategory = false;

  if (activeSubDef) {
    const matchedSubWpCat = findWpCategoryForSubKey(activeSubDef.key, categoryResult.data);
    if (matchedSubWpCat?.id) {
      resolvedCategories = [matchedSubWpCat.id];
    } else {
      resolvedCategories = undefined;
      missingSubCategory = true;
    }
  } else if (activeQuickFilter?.categories) {
    const extraSubIds =
      activeQuickFilter.newType === 'NEPALI_MUKHYA_SAMACHAR' ||
      activeQuickFilter.newType === 'NEPALI_NAJIRHARU'
        ? getSubCategoryWpIdsForType(activeQuickFilter.newType, categoryResult.data)
        : [];
    resolvedCategories = Array.from(new Set([...activeQuickFilter.categories, ...extraSubIds]));
  } else if (effectiveCategory) {
    resolvedCategories = [effectiveCategory];
  }

  const query = {
    lang,
    perPage: PER_PAGE,
    page,
    search,
    categories: resolvedCategories,
    order: 'desc' as const,
    orderBy: status === 'draft' ? ('modified' as const) : ('date' as const),
  };
  const privateStatus = status === 'draft' || status === 'trash';
  const lockedPrivateStatus = privateStatus && !hasWpAuth;

  const emptyListResult = { data: [], total: 0, totalPages: 0, page: 1, perPage: PER_PAGE };
  const emptyCounts = {
    all: 0,
    published: 0,
    drafts: hasWpAuth ? 0 : undefined,
    trashed: hasWpAuth ? 0 : undefined,
    failed: false,
  };

  const [listOutcome, counts] = missingSubCategory
    ? [{ ok: true as const, value: emptyListResult }, emptyCounts]
    : await Promise.all([
        lockedPrivateStatus
          ? Promise.resolve({ ok: true as const, value: null })
          : getWordPressPosts({
              ...query,
              embed: true,
              throwOnError: true,
              status: status === 'all' ? undefined : status,
              authenticated: privateStatus,
            })
              .then((value) => ({ ok: true as const, value }))
              .catch((error) => ({ ok: false as const, error })),
        getStatusCounts(lang, search, resolvedCategories, hasWpAuth).catch(() => ({
          all: undefined,
          published: undefined,
          drafts: undefined,
          trashed: undefined,
          failed: true,
        })),
      ]);

  const listResult = listOutcome.ok ? listOutcome.value : null;
  const listError = listOutcome.ok ? null : listOutcome.error;
  const errorId = listError ? randomUUID().slice(0, 8) : null;
  if (listError) console.error(`[${basePath}] ${errorId}`, listError);

  const resolvedAuthors = await batchResolvePostAuthorsForDisplay({
    posts: listResult?.data ?? [],
    lang,
  });

  const rawPosts = listResult?.data ?? [];
  const sortedPosts = [...rawPosts].sort((a, b) => {
    const timeA = new Date(status === 'draft' ? (a.modified || a.date) : (a.date || a.modified)).getTime() || 0;
    const timeB = new Date(status === 'draft' ? (b.modified || b.date) : (b.date || b.modified)).getTime() || 0;
    return timeB - timeA;
  });

  const posts: AdminPostRow[] = sortedPosts.map((p) => {
    const isModified = p.modified && p.modified !== p.date;
    const embedded = (p._embedded || undefined) as {
      author?: Array<{ name?: string } | number>;
      'wp:term'?: Array<Array<{ id?: number; name?: string; slug?: string }>>;
    } | undefined;
    const embeddedTerms = embedded?.['wp:term']?.[0] as WpCategoryLike[] | undefined;
    const subDef = lang === 'ne' ? resolvePostSubCategory(p.categories, categoryResult.data, embeddedTerms) : null;
    let type = mapCategoryToType(p.categories, lang);
    if (subDef && type === 'UNKNOWN') {
      type = subDef.parentType;
    }

    const authorRaw = Array.isArray(embedded?.author) ? embedded.author[0] : undefined;
    const authorDetails = resolvedAuthors.get(String(p.id));
    const authorName =
      authorDetails?.name ||
      (authorRaw && typeof authorRaw === 'object' ? authorRaw?.name : undefined) ||
      `WP Author (${p.author})`;
    const author = {
      name: authorName,
      image: authorDetails?.image || null,
      bio: authorDetails?.bio || null,
      role: authorDetails?.role || null,
      website: authorDetails?.website || null,
      initials: authorDetails?.initials || null,
    };
    const catNames =
      embedded?.['wp:term']?.[0]
        ?.map((c) => c?.name)
        .filter(Boolean)
        .join(', ') || '';

    const statusSuffix =
      p.status === 'publish' ? '' : p.status === 'trash' ? ' <span class="text-red-600 dark:text-red-400">— Trash</span>' : ' <span class="text-amber-600 dark:text-amber-400">— Draft</span>';

    return {
      id: String(p.id),
      titleHtml: sanitizeHtml((p.title?.rendered || '') + statusSuffix),
      type,
      subLabel: subDef?.label ?? null,
      status: p.status === 'publish' ? 'PUBLISHED' : p.status === 'trash' ? 'TRASH' : 'DRAFT',
      authorName,
      author,
      categories: catNames,
      dateHeadline: isModified ? 'Last Modified' : 'Published',
      dateValue: new Date(isModified ? p.modified : p.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      currentTab: status,
      lang,
      wpEditUrl: '',
    };
  });

  const wpBase = { en: getWordPressBaseUrl('en').replace(/\/wp-json.*$/, ''), ne: getWordPressBaseUrl('ne').replace(/\/wp-json.*$/, '') };

  const buildUrl = (overrides: {
    nextStatus?: string;
    nextCategory?: number;
    nextSub?: string;
    nextPage?: number;
    clearCategory?: boolean;
    clearSub?: boolean;
  } = {}) => {
    const params = new URLSearchParams();
    if (!isNepaliPortal && lang === 'ne') params.set('lang', 'ne');
    const s = overrides.nextStatus ?? status;
    if (s !== 'all') params.set('status', s);
    if (search) params.set('search', search);
    const cat = overrides.clearCategory ? undefined : (overrides.nextCategory ?? effectiveCategory);
    if (cat) params.set('category', String(cat));
    const nextSubVal = overrides.clearCategory || overrides.clearSub
      ? undefined
      : (overrides.nextSub ?? activeSubDef?.key);
    if (nextSubVal) params.set('sub', nextSubVal);
    if (overrides.nextPage && overrides.nextPage > 1) params.set('page', String(overrides.nextPage));
    const qs = params.toString();
    return `${basePath}${qs ? `?${qs}` : ''}`;
  };

  const tabs = [
    { key: 'all', label: 'All', count: counts.all, locked: false },
    { key: 'publish', label: 'Published', count: counts.published, locked: false },
    { key: 'draft', label: 'Drafts', count: counts.drafts, locked: !hasWpAuth },
    { key: 'trash', label: 'Trash', count: counts.trashed, locked: !hasWpAuth },
  ];

  const activeCount =
    status === 'all'
      ? counts.all
      : status === 'publish'
        ? counts.published
        : status === 'draft'
          ? counts.drafts
          : counts.trashed;
  const total = activeCount ?? listResult?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const shownTotal = activeCount ?? listResult?.total;

  const createHref = isNepaliPortal
    ? activeSubDef
      ? `/admin/nepali/posts/new?type=${activeSubDef.parentType}&sub=${activeSubDef.key}`
      : `/admin/nepali/posts/new${activeQuickFilter?.newType ? `?type=${activeQuickFilter.newType}` : ''}`
    : `/admin/posts/new${lang === 'ne' ? '?lang=ne' : ''}`;

  const subFilterType =
    activeSubDef?.parentType ??
    (activeQuickFilter?.newType === 'NEPALI_MUKHYA_SAMACHAR' || activeQuickFilter?.newType === 'NEPALI_NAJIRHARU'
      ? activeQuickFilter.newType
      : null);
  const subFilterOptions = subFilterType ? getSubCategoriesForType(subFilterType) : [];

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
      {isNepaliPortal && (
        <div className="mb-4">
          <Link
            href="/admin/nepali"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:text-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Nepali Portal (नेपाली पोर्टल)
          </Link>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy dark:text-white tracking-tight">
            {isNepaliPortal ? 'नेपाली सामग्री (Nepali Posts)' : 'Posts'}
          </h1>
          <p className="mt-2 text-text-secondary font-medium">
            {isNepaliPortal
              ? 'सामान्य समाचार, अदालत समाचार, मुख्य फैसला (लेख/PDF), नजिरहरु (लेख/PDF) र ब्लग/विचार।'
              : 'News, blogs & facts — full control over English WordPress articles without leaving the panel.'}
          </p>
        </div>
        <div className="flex-shrink-0 flex flex-wrap gap-3">
          {isNepaliPortal ? (
            <Link
              href="/admin/nepali/acts"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-bold text-navy dark:text-white hover:border-accent transition-colors"
            >
              <Scroll className="h-4 w-4 text-accent" aria-hidden="true" />
              ऐन तथा कानून (PDF)
            </Link>
          ) : (
            <div className="flex rounded-xl border border-border overflow-hidden" role="group" aria-label="Content language">
              <Link
                href={`/admin/posts${status !== 'all' ? `?status=${status}` : ''}`}
                className={`px-4 py-2.5 text-sm font-bold transition-colors ${lang === 'en' ? 'bg-navy text-white' : 'bg-white dark:bg-zinc-800 text-text-secondary hover:bg-slate-50 dark:hover:bg-zinc-700'}`}
              >
                English
              </Link>
              <Link
                href="/admin/nepali"
                className={`px-4 py-2.5 text-sm font-bold transition-colors ${lang === 'ne' ? 'bg-navy text-white' : 'bg-white dark:bg-zinc-800 text-text-secondary hover:bg-slate-50 dark:hover:bg-zinc-700'}`}
              >
                नेपाली पोर्टल &rarr;
              </Link>
            </div>
          )}
          <Link
            href={createHref}
            className="inline-flex items-center justify-center px-6 py-2.5 border border-transparent shadow-[0_4px_14px_0_rgba(var(--color-accent),0.39)] text-sm font-bold rounded-xl text-white bg-accent hover:bg-accent/90 transition-all duration-300 hover:-translate-y-0.5"
          >
            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            {isNepaliPortal ? 'Create Nepali Post' : 'Create Post'}
          </Link>
        </div>
      </div>

      {/* Nepali quick category tabs */}
      {isNepaliPortal && (
        <div className="mb-5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {NEPALI_QUICK_FILTERS.map((item) => {
              const active = effectiveCategory === item.category;
              return (
                <Link
                  key={item.label}
                  href={buildUrl({
                    nextCategory: item.category,
                    clearCategory: item.category === undefined,
                    clearSub: true,
                    nextPage: 1,
                  })}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'bg-white dark:bg-zinc-900 border border-black/10 dark:border-white/10 text-text-secondary hover:text-navy dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {subFilterOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pl-1">
              <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider mr-1">
                उप-वर्ग:
              </span>
              <Link
                href={buildUrl({
                  nextCategory: effectiveCategory,
                  clearSub: true,
                  nextPage: 1,
                })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  !activeSubDef
                    ? 'bg-navy text-white dark:bg-white dark:text-navy shadow-2xs'
                    : 'bg-slate-100 dark:bg-zinc-800 text-text-secondary hover:text-navy dark:hover:text-white'
                }`}
              >
                सबै
              </Link>
              {subFilterOptions.map((opt) => {
                const isSubActive = activeSubDef?.key === opt.key;
                return (
                  <Link
                    key={opt.key}
                    href={buildUrl({
                      nextCategory: opt.parentWpCategoryId,
                      nextSub: opt.key,
                      nextPage: 1,
                    })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors font-nepali ${
                      isSubActive
                        ? 'bg-navy text-white dark:bg-white dark:text-navy shadow-2xs'
                        : 'bg-slate-100 dark:bg-zinc-800 text-text-secondary hover:text-navy dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Status tabs with counts */}
      <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm font-medium">
        {tabs.map((tab) => (
          tab.locked ? (
            <span
              key={tab.key}
              title={`Requires ${credentialHint(lang)}`}
              className="px-3 py-1.5 rounded-lg text-text-muted/60 font-bold cursor-not-allowed select-none"
              aria-disabled="true"
            >
              🔒 {tab.label} ({tab.count})
            </span>
          ) : (
            <Link
              key={tab.key}
              href={buildUrl({ nextStatus: tab.key, nextPage: 1 })}
              className={`px-3 py-1.5 rounded-lg transition-colors font-bold ${
                status === tab.key
                  ? 'bg-accent/10 text-accent dark:bg-accent/20'
                  : 'text-text-secondary hover:text-navy dark:text-white/60 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {tab.label} <span className="tabular-nums">({tab.count ?? '—'})</span>
            </Link>
          )
        ))}
      </div>

      {tabs.some(t => t.locked) ? (
        <p className="mb-4 text-xs text-text-muted font-medium">
          🔒 Drafts &amp; Trash need {credentialHint(lang)} — full post control works once they are configured in the environment.
        </p>
      ) : null}

      {counts.failed ? (
        <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          Post counts are unavailable because WordPress did not answer. The list below is still shown.
        </p>
      ) : null}

      {!categoryOutcome.ok ? (
        <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          Categories could not be loaded, so the category filter is empty.
        </p>
      ) : null}

      {/* Filter bar */}
      <form action={basePath} method="get" className="mb-4 flex flex-wrap items-end gap-3">
        {!isNepaliPortal && lang === 'ne' ? <input type="hidden" name="lang" value="ne" /> : null}
        {status !== 'all' ? <input type="hidden" name="status" value={status} /> : null}
        <div>
          <label htmlFor="category" className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1">Category</label>
          <select
            id="category"
            name="category"
            defaultValue={category || ''}
            className="px-4 py-2 rounded-lg border border-border bg-white dark:bg-zinc-800 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/50"
          >
            <option value="">All categories</option>
            {categoryResult.data.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[220px]">
          <label htmlFor="post-search" className="block text-xs font-bold text-text-muted uppercase tracking-wider mb-1">Search</label>
          <input
            id="post-search"
            name="search"
            defaultValue={search || ''}
            placeholder={`Search ${lang === 'ne' ? 'Nepali' : 'English'} posts…`}
            className="w-full px-4 py-2 rounded-lg border border-border bg-white dark:bg-zinc-800 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/50"
          />
        </div>
        <MotionButton
          type="submit"
          className="px-6 py-2 rounded-lg text-sm font-bold bg-navy text-white hover:bg-navy/90 transition-colors"
        >
          Filter
        </MotionButton>
      </form>

      {/* Result count + pagination header */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm text-text-muted font-medium">
        <span>{shownTotal === undefined ? 'Count unavailable' : `${shownTotal} item${shownTotal === 1 ? '' : 's'}`}</span>
        {totalPages > 1 ? (
          <span>
            Page {page} of {totalPages}
          </span>
        ) : null}
      </div>

      <div className="mb-6 flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={buildUrl({ nextPage: page - 1 })}
            className="px-4 py-2 rounded-lg border border-border bg-white dark:bg-zinc-800 text-sm font-bold text-text-primary hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors"
          >
            ← Prev
          </Link>
        ) : null}
        {page < totalPages ? (
          <Link
            href={buildUrl({ nextPage: page + 1 })}
            className="px-4 py-2 rounded-lg border border-border bg-white dark:bg-zinc-800 text-sm font-bold text-text-primary hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors"
          >
            Next →
          </Link>
        ) : null}
      </div>

      {lockedPrivateStatus ? (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-10 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
          <h2 className="text-lg font-extrabold text-amber-900 dark:text-amber-200">This view needs WordPress credentials</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-amber-800 dark:text-amber-200">
            Drafts and trash are private WordPress records. Configure {credentialHint(lang)} on the server, then reload.
          </p>
          <Link href={basePath} className="mt-5 inline-flex rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-navy/90">
            Back to all posts
          </Link>
        </div>
      ) : listError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/30">
          <h2 className="text-lg font-extrabold text-red-900 dark:text-red-200">Posts could not be loaded</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-red-800 dark:text-red-200">{describeWordPressError(listError, lang)}</p>
          {errorId ? <p className="mt-3 text-xs font-mono text-red-700/80 dark:text-red-300/80">Reference: {errorId}</p> : null}
          <Link href={buildUrl({ nextStatus: status })} className="mt-5 inline-flex rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white hover:bg-navy/90">
            Try again
          </Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-black/5 dark:border-white/5 overflow-hidden">
          <PostsTableClient
            posts={posts}
            role={session.user.role}
            wpAdminBase={wpBase}
            editBasePath={basePath}
          />
        </div>
      )}

      {/* Bottom pagination */}
      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3">
          {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 3, totalPages - 6));
            const p = start + i;
            if (p > totalPages) return null;
            return (
              <Link
                key={p}
                href={buildUrl({ nextPage: p })}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                  p === page
                    ? 'bg-navy text-white'
                    : 'bg-white dark:bg-zinc-800 border border-border text-text-secondary hover:bg-slate-50 dark:hover:bg-zinc-700'
                }`}
              >
                {p}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
