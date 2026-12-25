'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Plus } from 'lucide-react';

export interface AdminNepaliAddOption {
  label: string;
  href: string;
  count?: number | null;
}

/**
 * Compact dropdown menu rendered on the "+ Add" button inside Nepali Portal cards
 * that have sub-categories (मुख्य फैसला, नजिरहरु, ऐन तथा कानून), keeping the
 * 6 portal cards uniform and minimal while giving 1-click direct posting.
 */
export default function AdminNepaliAddMenu({
  title,
  options,
}: {
  title: string;
  options: readonly AdminNepaliAddOption[];
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Add inside ${title}`}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-bold hover:bg-accent-hover transition-colors"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Add</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`${title} विकल्पहरू`}
          className="absolute left-0 bottom-full mb-2 w-60 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-xl py-1.5 z-40"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted border-b border-black/5 dark:border-white/5 font-nepali">
            {title} — सिधै थप्नुहोस्
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {options.map((opt) => (
              <Link
                key={opt.href}
                href={opt.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-navy dark:text-slate-100 hover:bg-accent/10 hover:text-accent transition-colors font-nepali"
              >
                <span className="truncate">{opt.label}</span>
                {typeof opt.count === 'number' && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 text-text-muted tabular-nums shrink-0">
                    {opt.count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
