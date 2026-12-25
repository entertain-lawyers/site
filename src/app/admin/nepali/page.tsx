import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getWordPressCategories, getWordPressPosts, hasWordPressCredentials, type WordPressCategory } from '@/lib/wordpress';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Newspaper,
  Gavel,
  Zap,
  Scale,
  BookText,
  MessageSquare,
  Plus,
  ExternalLink,
  FileText,
} from 'lucide-react';
import WordPressCredentialsNotice from '@/components/admin/WordPressCredentialsNotice';
import {
  findWpCategoryForSubKey,
  getSubCategoriesForType,
  getSubCategoryWpIdsForType,
} from '@/lib/nepali-subcategories';
import { NEPALI_ACT_CATEGORIES } from '@/modules/acts/act.constants';

export const dynamic = 'force-dynamic';

async function safeWpCount(categories: number[]): Promise<number | null> {
  try {
    const res = await getWordPressPosts({
      lang: 'ne',
      categories,
      status: 'publish',
      perPage: 1,
      page: 1,
      embed: false,
      fields: 'id',
      throwOnError: true,
    });
    return res.total ?? 0;
  } catch {
    return null;
  }
}

async function safeWpCategories(hasAuth: boolean): Promise<WordPressCategory[]> {
  try {
    const res = await getWordPressCategories({
      lang: 'ne',
      perPage: 100,
      fields: 'id,name,slug,parent,count',
      revalidate: 0,
      authenticated: hasAuth,
      throwOnError: true,
    });
    return res.data;
  } catch {
    return [];
  }
}

export default async function AdminNepaliHubPage() {
  const session = await auth();
  if (!session?.user?.id || (session.user.role !== 'ADMIN' && session.user.role !== 'EDITOR')) {
    redirect('/');
  }

  const hasNepaliWpAuth = hasWordPressCredentials('ne');
  const wpCategories = await safeWpCategories(hasNepaliWpAuth);

  const mukhyaSubIds = getSubCategoryWpIdsForType('NEPALI_MUKHYA_SAMACHAR', wpCategories);
  const najirSubIds = getSubCategoryWpIdsForType('NEPALI_NAJIRHARU', wpCategories);

  const [
    samanyaCount,
    adalatCount,
    mukhyaCount,
    najirCount,
    blogCount,
    ainGroups,
  ] = await Promise.all([
    safeWpCount([58, 65, 66]),
    safeWpCount([56, 68, 55, 69]),
    safeWpCount(Array.from(new Set([58, 63, ...mukhyaSubIds]))),
    safeWpCount(Array.from(new Set([57, 79, ...najirSubIds]))),
    safeWpCount([61, 60]),
    prisma.actLaw.groupBy({
      by: ['category'],
      where: { category: { startsWith: 'NE_' } },
      _count: { _all: true },
    }).catch(() => []),
  ]);

  const ainCountByCat = new Map<string, number>(
    ainGroups.map((g) => [g.category, g._count._all])
  );
  const ainCount = Array.from(ainCountByCat.values()).reduce((sum, n) => sum + n, 0);

  const buildSubSections = (type: 'NEPALI_MUKHYA_SAMACHAR' | 'NEPALI_NAJIRHARU') =>
    getSubCategoriesForType(type).map((sub) => {
      const matched = findWpCategoryForSubKey(sub.key, wpCategories);
      return {
        key: sub.key,
        label: sub.label,
        count: matched ? matched.count : wpCategories.length > 0 ? 0 : null,
        newHref: `/admin/nepali/posts/new?type=${sub.parentType}&sub=${sub.key}`,
        manageHref: `/admin/nepali/posts?category=${sub.parentWpCategoryId}&sub=${sub.key}`,
      };
    });

  const ainSubSections = NEPALI_ACT_CATEGORIES.map((cat) => ({
    key: cat.value,
    label: cat.shortLabel,
    count: ainCountByCat.get(cat.value) ?? 0,
    newHref: `/admin/nepali/acts/new?category=${cat.value}`,
    manageHref: `/admin/nepali/acts?category=${cat.value}`,
  }));

  const sections = [
    {
      title: 'सामान्य समाचार',
      formatBadge: 'Written',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
      count: samanyaCount,
      icon: Newspaper,
      manageHref: '/admin/nepali/posts?category=58',
      newHref: '/admin/nepali/posts/new?type=NEPALI_SAMANYA_SAMACHAR',
      liveHref: '/nepali/samanya-samachar',
      subSections: null,
    },
    {
      title: 'अदालत समाचार',
      formatBadge: 'Written',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
      count: adalatCount,
      icon: Gavel,
      manageHref: '/admin/nepali/posts?category=56',
      newHref: '/admin/nepali/posts/new?type=NEPALI_ADALAT_SAMACHAR',
      liveHref: '/nepali/adalat-samachar',
      subSections: null,
    },
    {
      title: 'मुख्य फैसला',
      formatBadge: 'Written • PDF',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
      count: mukhyaCount,
      icon: Zap,
      manageHref: '/admin/nepali/posts?category=63',
      newHref: '/admin/nepali/posts/new?type=NEPALI_MUKHYA_SAMACHAR',
      liveHref: '/nepali/mukhya-faisla',
      subSections: buildSubSections('NEPALI_MUKHYA_SAMACHAR'),
    },
    {
      title: 'नजिरहरु',
      formatBadge: 'Written • PDF',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
      count: najirCount,
      icon: Scale,
      manageHref: '/admin/nepali/posts?category=57',
      newHref: '/admin/nepali/posts/new?type=NEPALI_NAJIRHARU',
      liveHref: '/nepali/najirharu',
      subSections: buildSubSections('NEPALI_NAJIRHARU'),
    },
    {
      title: 'ऐन तथा कानून',
      formatBadge: 'PDF Only',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40',
      count: ainCount,
      icon: BookText,
      manageHref: '/admin/nepali/acts',
      newHref: '/admin/nepali/acts/new',
      liveHref: '/nepali/ain-kanun',
      subSections: ainSubSections,
    },
    {
      title: 'ब्लग, बिचार, अन्य',
      formatBadge: 'Written',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
      count: blogCount,
      icon: MessageSquare,
      manageHref: '/admin/nepali/posts?category=61',
      newHref: '/admin/nepali/posts/new?type=NEPALI_BLOG_BICHAR',
      liveHref: '/nepali/blog-bichar',
      subSections: null,
    },
  ];

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
        <h1 className="text-3xl font-extrabold text-navy dark:text-white tracking-tight">
          नेपाली पोर्टल
        </h1>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/nepali"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-navy dark:text-white hover:border-accent transition-colors"
          >
            <span>Live Site</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            href="/admin/nepali/acts/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-accent/30 bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Upload ऐन PDF
          </Link>
          <Link
            href="/admin/nepali/posts/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-accent hover:bg-accent-hover transition-all shadow-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Post
          </Link>
        </div>
      </div>

      {!hasNepaliWpAuth && <WordPressCredentialsNotice />}

      {/* 6 Minimal Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.title}
              className="group bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-accent/30 transition-all duration-200"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="h-11 w-11 rounded-2xl bg-accent/10 text-accent flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${section.badgeClass}`}>
                      {section.formatBadge}
                    </span>
                    {section.count !== null && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-zinc-800 text-navy dark:text-zinc-200 tabular-nums">
                        {section.count}
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="text-xl font-extrabold text-navy dark:text-white tracking-tight">
                  {section.title}
                </h2>

                {section.subSections && section.subSections.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-black/5 dark:border-white/5 pt-3.5">
                    {section.subSections.map((sub) => (
                      <div
                        key={sub.key}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-zinc-800/60 px-3 py-2 border border-black/5 dark:border-white/5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-navy dark:text-slate-100 truncate font-nepali">
                            {sub.label}
                          </span>
                          {sub.count !== null && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-zinc-900 text-text-muted border border-black/5 dark:border-white/10 tabular-nums">
                              {sub.count}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Link
                            href={sub.newHref}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/10 text-accent hover:bg-accent hover:text-white text-[11px] font-bold transition-colors"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Post
                          </Link>
                          <Link
                            href={sub.manageHref}
                            className="inline-flex items-center px-2 py-1 rounded-lg border border-black/10 dark:border-white/10 text-[11px] font-bold text-text-secondary hover:text-navy dark:hover:text-white hover:bg-white dark:hover:bg-zinc-800 transition-colors"
                          >
                            List
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link
                    href={section.newHref}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-bold hover:bg-accent-hover transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </Link>
                  <Link
                    href={section.manageHref}
                    className="inline-flex items-center px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-bold text-navy dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Manage
                  </Link>
                </div>

                <a
                  href={section.liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View live"
                  className="p-2 rounded-xl text-text-muted hover:text-accent hover:bg-accent/5 transition-colors"
                  aria-label={`View ${section.title} on live site`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
