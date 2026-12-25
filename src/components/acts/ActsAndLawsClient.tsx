'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  FileText,
  Eye,
  Download,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Scale,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { ACT_CATEGORIES, NEPALI_ACT_CATEGORIES } from '@/modules/acts/act.constants';
import { searchMatches } from '@/lib/translit-search';
import { m } from '@/components/motion/primitives';
import { springSnappy } from '@/lib/motion';

export interface ActItem {
  id: string;
  title: string;
  titleEn: string | null;
  slug: string;
  category: string;
  description: string | null;
  documentUrl: string | null;
  fileSize: number | null;
  publishDate: Date | string | null;
  status: string;
}

interface ActsAndLawsClientProps {
  initialActs: ActItem[];
  lang?: 'en' | 'ne';
  initialCategory?: string;
}

const ITEMS_PER_PAGE = 10; // 5 per column on desktop for a balanced 2-column layout

export default function ActsAndLawsClient({
  initialActs,
  lang = 'en',
  initialCategory,
}: ActsAndLawsClientProps) {
  const isNepali = lang === 'ne';
  const categories = useMemo(
    () =>
      isNepali
        ? NEPALI_ACT_CATEGORIES.map((c) => ({ value: c.value, label: c.shortLabel }))
        : ACT_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
    [isNepali]
  );

  const resolvedInitialCategory =
    initialCategory && categories.some((c) => c.value === initialCategory)
      ? initialCategory
      : 'ALL';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(resolvedInitialCategory);
  const [currentPage, setCurrentPage] = useState(1);

  // Category mapping
  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.value, c.label));
    return map;
  }, [categories]);

  // Filter and sort items alphabetically A-Z
  const filteredActs = useMemo(() => {
    let result = [...initialActs];

    if (selectedCategory !== 'ALL') {
      result = result.filter((act) => act.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      // Transliteration-aware fuzzy match (same matcher as site-wide search):
      // typos, roman queries against Devanagari titles and vice versa.
      result = result.filter(
        (act) =>
          searchMatches(act.title, q) ||
          (act.titleEn ? searchMatches(act.titleEn, q) : false) ||
          searchMatches(act.slug, q) ||
          (act.description ? searchMatches(act.description, q) : false)
      );
    }

    // Always Alphabetical Order A-Z
    result.sort((a, b) => a.title.localeCompare(b.title, 'ne-NP', { sensitivity: 'base' }));

    return result;
  }, [initialActs, selectedCategory, searchQuery]);

  // Reset page when filter changes
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // Pagination calculation
  const totalItems = filteredActs.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedActs = useMemo(() => {
    const start = (validCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredActs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredActs, validCurrentPage]);

  const startIndex = (validCurrentPage - 1) * ITEMS_PER_PAGE;

  const handleDownload = (act: ActItem) => {
    if (!act.documentUrl) {
      alert(`The document for "${act.title}" is being prepared and will be uploaded shortly.`);
      return;
    }
    const a = document.createElement('a');
    a.href = act.documentUrl;
    a.download = `${act.slug || 'document'}.pdf`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleView = (act: ActItem) => {
    if (!act.documentUrl) {
      alert(`The document for "${act.title}" is being prepared and will be uploaded shortly.`);
      return;
    }
    // Open the PDF itself in a new tab — the browser's native PDF viewer is
    // reliable everywhere, unlike embedded preview iframes (external gazette
    // sites and storage providers block framing; CSP/XFO keep fighting it).
    window.open(`/api/acts/${act.id}/pdf`, '_blank', 'noopener,noreferrer');
  };

  const copy = isNepali
    ? {
        badge: 'नेपाली कानूनी अभिलेख',
        title: 'ऐन तथा कानून',
        subtitle: 'नेपालका प्रचलित संविधान, ऐन, नियम, अध्यादेश तथा कानूनी दस्तावेजहरू',
        searchPlaceholder: 'ऐन, कानून वा नियमावली खोज्नुहोस्...',
        allFilter: 'सबै',
        allPill: 'सबै',
        showingPrefix: 'जम्मा',
        showingSuffix: 'ऐन तथा कानून',
        orderLabel: 'वर्णानुक्रम (A–Z / क–ज्ञ)',
        emptyTitle: 'कुनै पनि ऐन वा कानून भेटिएन',
        emptySubtitle: 'तपाईंको खोजी अनुसार कुनै दस्तावेज फेला परेन। कृपया अर्को शब्द वा श्रेणी छान्नुहोस्।',
        resetBtn: 'फिल्टर हटाउनुहोस्',
        nextBtn: 'अर्को',
        viewBtn: 'हेर्नुहोस्',
        downloadBtn: 'डाउनलोड',
      }
    : {
        badge: 'Nepal Legal Repository',
        title: 'Acts and Laws',
        subtitle: 'Get all the important Acts, Laws & Regulations in Alphabetical order',
        searchPlaceholder: 'Search Acts, Laws, Regulations...',
        allFilter: 'Short list: All',
        allPill: 'All',
        showingPrefix: 'Showing',
        showingSuffix: 'Acts & Laws',
        orderLabel: 'Alphabetical Order (A–Z)',
        emptyTitle: 'No acts or laws found',
        emptySubtitle: `No legal documents match your search “${searchQuery}”. Try another term or reset your category.`,
        resetBtn: 'Reset Filters',
        nextBtn: 'Next',
        viewBtn: 'View',
        downloadBtn: 'Download',
      };

  return (
    <div className={`min-h-screen bg-background dark:bg-zinc-950 text-navy dark:text-white pb-20 ${isNepali ? 'font-nepali' : ''}`}>
      {/* Top Hero Banner */}
      <div className="relative border-b border-border/50 bg-background dark:bg-zinc-900/60 backdrop-blur-md pt-12 pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {isNepali && (
            <div className="mb-4 text-left">
              <Link
                href="/nepali"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                मुख्य पृष्ठमा फर्कनुहोस्
              </Link>
            </div>
          )}

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent dark:text-accent-light text-xs font-bold mb-4">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.badge}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-navy dark:text-white">
            {copy.title}
          </h1>

          <p className="mt-3 text-base sm:text-lg text-text-secondary dark:text-zinc-400 max-w-2xl mx-auto font-medium">
            {copy.subtitle}
          </p>

          {/* Controls Bar: Search & Short List */}
          <div className="mt-8 max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder={copy.searchPlaceholder}
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-medium text-navy dark:text-white shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all placeholder:text-text-muted"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary rounded-lg"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Short List Dropdown Filter */}
            <div className="relative sm:w-60">
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  aria-label="Short list filter"
                  className="w-full appearance-none rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 pl-4 pr-10 py-3.5 text-sm font-bold text-navy dark:text-white shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all cursor-pointer"
                >
                  <option value="ALL">{copy.allFilter}</option>
                  {categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <Filter className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-accent" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Quick Category Filter Pills — active pill slides between buttons
              (same layoutId animation as the top navbar) */}
          <div className="mt-5 flex items-center justify-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleCategoryChange('ALL')}
              className={`relative isolate text-xs px-3 py-1.5 rounded-full font-bold transition-colors ${
                selectedCategory === 'ALL'
                  ? 'text-white'
                  : 'bg-white dark:bg-zinc-800 border border-black/5 dark:border-white/10 text-text-secondary hover:text-text-primary'
              }`}
            >
              {selectedCategory === 'ALL' && (
                <m.span
                  layoutId={isNepali ? 'ne-acts-category-pill' : 'acts-category-pill'}
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-full bg-accent shadow-sm"
                  transition={springSnappy}
                />
              )}
              {copy.allPill}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => handleCategoryChange(cat.value)}
                className={`relative isolate text-xs px-3 py-1.5 rounded-full font-bold transition-colors ${
                  selectedCategory === cat.value
                    ? 'text-white'
                    : 'bg-white dark:bg-zinc-800 border border-black/5 dark:border-white/10 text-text-secondary hover:text-text-primary'
                }`}
              >
                {selectedCategory === cat.value && (
                  <m.span
                    layoutId={isNepali ? 'ne-acts-category-pill' : 'acts-category-pill'}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-full bg-accent shadow-sm"
                    transition={springSnappy}
                  />
                )}
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Results Counter & Order Signal */}
        <div className="flex items-center justify-between text-xs text-text-muted mb-6 px-1">
          <span className="font-semibold">
            {copy.showingPrefix} <strong className="text-navy dark:text-white">{filteredActs.length}</strong> {copy.showingSuffix}
            {selectedCategory !== 'ALL' &&
              (isNepali
                ? ` (${categoryLabelMap.get(selectedCategory)})`
                : ` in ${categoryLabelMap.get(selectedCategory)}`)}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-accent">
            <Sparkles className="h-3 w-3" aria-hidden="true" /> {copy.orderLabel}
          </span>
        </div>

        {/* 2-Column Grid Layout: linear on mobile, balanced 2 columns on desktop */}
        {paginatedActs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
            {paginatedActs.map((act, i) => (
              <ActCard
                key={act.id}
                act={act}
                index={startIndex + i + 1}
                categoryLabel={categoryLabelMap.get(act.category) || act.category}
                isNepali={isNepali}
                viewLabel={copy.viewBtn}
                downloadLabel={copy.downloadBtn}
                onView={() => handleView(act)}
                onDownload={() => handleDownload(act)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/10 p-12 text-center max-w-lg mx-auto">
            <BookOpen className="h-10 w-10 text-text-muted mx-auto mb-3 opacity-40" aria-hidden="true" />
            <h3 className="text-lg font-bold text-navy dark:text-white">{copy.emptyTitle}</h3>
            <p className="mt-1 text-xs text-text-secondary">
              {copy.emptySubtitle}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('ALL');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-accent text-white text-xs font-bold hover:bg-accent-hover transition-colors"
            >
              {copy.resetBtn}
            </button>
          </div>
        )}

        {/* Pagination matching the sketch: (1) (2) (3) [Next] */}
        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage <= 1}
              aria-label="Previous page"
              className="inline-flex items-center justify-center h-10 w-10 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-bold text-navy dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors shadow-sm"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setCurrentPage(pageNumber)}
                className={`inline-flex items-center justify-center h-10 w-10 rounded-xl text-sm font-bold transition-all ${
                  validCurrentPage === pageNumber
                    ? 'bg-accent text-white shadow-md shadow-accent/20 scale-105'
                    : 'border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-navy dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800 shadow-sm'
                }`}
              >
                {pageNumber}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage >= totalPages}
              aria-label="Next page"
              className="inline-flex items-center gap-1 px-4 h-10 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-sm font-bold text-navy dark:text-white hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors shadow-sm"
            >
              <span>{copy.nextBtn}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Single Act Card matching the sketch notation

/** Show the English-only title on the English site; keep full title on the Nepali site. */
function displayTitle(act: ActItem, isNepali: boolean): string {
  if (isNepali) return act.title.trim();
  if (act.titleEn && act.titleEn.trim()) return act.titleEn.trim();
  return act.title.replace(/\s*\([^()]*[\u0900-\u097F][^()]*\)\s*/gu, '').trim();
}

function ActCard({
  act,
  index,
  categoryLabel,
  isNepali,
  viewLabel,
  downloadLabel,
  onView,
  onDownload,
}: {
  act: ActItem;
  index: number;
  categoryLabel: string;
  isNepali: boolean;
  viewLabel: string;
  downloadLabel: string;
  onView: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-border/70 dark:border-white/10 bg-white dark:bg-zinc-900 p-3 sm:p-3.5 shadow-sm hover:shadow-md hover:border-accent/40 transition-all duration-200">
      <div className="flex items-start gap-3 sm:gap-3.5">
        {/* Index number bubble */}
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent/10 dark:bg-accent/15 text-accent dark:text-accent-light font-extrabold text-xs shadow-xs">
          {index}
        </div>

        {/* Title and metadata */}
        <div className="flex-1 min-w-0 pr-1">
          <h2 className="text-sm sm:text-base font-extrabold text-navy dark:text-white leading-snug group-hover:text-accent transition-colors line-clamp-2">
            {displayTitle(act, isNepali)}
          </h2>

          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-zinc-800 text-text-secondary dark:text-zinc-300 border border-black/5 dark:border-white/5">
              {categoryLabel}
            </span>
            {act.documentUrl && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <FileText className="h-3 w-3" aria-hidden="true" />
                PDF
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons: [View] [Download] matching the sketch */}
      <div className="mt-3 pt-2.5 border-t border-border/40 dark:border-white/5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-zinc-800/80 text-xs font-bold text-navy dark:text-white hover:border-accent hover:text-accent dark:hover:border-accent transition-all active:scale-[0.98]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewLabel}</span>
        </button>

        <button
          type="button"
          onClick={onDownload}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-bold text-white hover:bg-accent-hover shadow-xs transition-all active:scale-[0.98]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{downloadLabel}</span>
        </button>
      </div>
    </div>
  );
}
