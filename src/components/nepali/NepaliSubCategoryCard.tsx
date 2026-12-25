import Link from 'next/link';
import { ArrowRight, type LucideIcon } from 'lucide-react';

interface NepaliSubCategoryCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  parentTitle: string;
  count?: number | null;
}

/**
 * Editorial sub-category card used inside Nepali category pages
 * (/nepali/mukhya-faisla and /nepali/najirharu), intentionally distinct
 * from the homepage HomeCategoryCard layout.
 */
export function NepaliSubCategoryCard({
  title,
  description,
  href,
  icon: Icon,
  parentTitle,
  count,
}: NepaliSubCategoryCardProps) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="group relative flex flex-col justify-between h-full rounded-2xl bg-white dark:bg-zinc-900 border border-black/8 dark:border-white/10 overflow-hidden shadow-xs hover:shadow-lg hover:border-accent/40 dark:hover:border-accent/50 transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {/* Top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-navy via-accent to-navy/80 dark:from-blue-500 dark:via-accent dark:to-blue-400 opacity-75 group-hover:opacity-100 transition-opacity" />

      <div className="p-6 flex flex-col flex-1">
        {/* Header row: framed icon + category eyebrow / count */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="h-12 w-12 rounded-2xl bg-navy/6 dark:bg-white/8 border border-navy/10 dark:border-white/10 text-navy dark:text-blue-300 flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-white group-hover:border-accent transition-colors duration-300">
            <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-zinc-800 text-text-secondary dark:text-zinc-300 font-nepali">
              {parentTitle}
            </span>
            {typeof count === 'number' && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-accent/10 text-accent dark:bg-accent/20 tabular-nums">
                {count}
              </span>
            )}
          </div>
        </div>

        {/* Title & description */}
        <h2 className="text-xl sm:text-2xl font-extrabold text-navy dark:text-white group-hover:text-accent transition-colors font-nepali leading-snug mb-2">
          {title}
        </h2>
        <p className="text-sm text-text-secondary dark:text-zinc-400 leading-relaxed font-nepali">
          {description}
        </p>

        {/* Footer CTA */}
        <div className="mt-6 pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs font-bold text-navy dark:text-slate-200 group-hover:text-accent transition-colors font-nepali">
          <span>सामग्री हेर्नुहोस्</span>
          <ArrowRight
            className="h-4 w-4 transform transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
