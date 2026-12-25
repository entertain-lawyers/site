import Link from "next/link";
import { LucideIcon } from "lucide-react";

export interface HomeCategorySubOption {
  label: string;
  href: string;
}

interface HomeCategoryCardProps {
  title: React.ReactNode;
  subtitle: string;
  href: string;
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  subOptions?: readonly HomeCategorySubOption[];
}

export function HomeCategoryCard({ title, subtitle, href, icon: Icon, subOptions }: HomeCategoryCardProps) {
  const hasSubOptions = Boolean(subOptions && subOptions.length > 0);

  const cardInner = (
    <div className="h-full min-h-32 sm:min-h-36 bg-white dark:bg-zinc-900 px-5 sm:px-8 py-5 rounded-2xl border border-border dark:border-white/10 shadow-[0_2px_12px_rgb(0,0,0,0.08)] dark:shadow-none transition-[box-shadow,border-color] duration-400 ease-out hover:shadow-[0_12px_36px_-10px_rgba(26,41,66,0.12)] dark:hover:shadow-[0_8px_30px_-6px_rgba(37,99,235,0.12)] hover:border-navy/20 dark:hover:border-blue-500/30 flex flex-row items-center justify-between relative overflow-hidden z-0">
      {hasSubOptions && (
        <Link
          href={href}
          prefetch={false}
          aria-label={typeof title === "string" ? title : subtitle || undefined}
          className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy dark:focus-visible:ring-blue-500/50"
        />
      )}

      {/* Premium Graphic Composition (Right) */}
      <div className="absolute right-[-2rem] sm:right-[-2.5rem] top-1/2 -translate-y-1/2 w-[130px] h-[130px] sm:w-[180px] sm:h-[180px] rounded-full bg-navy/95 dark:bg-gradient-to-br dark:from-blue-900/30 dark:to-zinc-800/40 backdrop-blur-md border border-navy/80 dark:border-white/5 flex items-center justify-center pr-3 sm:pr-6 transition-all duration-500 ease-out group-hover:bg-navy dark:group-hover:from-blue-800/40 dark:group-hover:to-zinc-700/50 motion-reduce:transition-none pointer-events-none shadow-sm dark:shadow-none">
        <Icon
          className="w-9 h-9 sm:w-12 sm:h-12 text-white/50 dark:text-blue-200/80 transition-all duration-500 ease-out group-hover:text-white dark:group-hover:text-blue-100 group-hover:scale-[1.15] motion-reduce:group-hover:scale-100 drop-shadow-md dark:drop-shadow-none"
          strokeWidth={1.25}
        />
      </div>

      {/* Text Content (Left) */}
      <div className={`flex flex-col items-start justify-center text-left relative ${hasSubOptions ? "z-20 pointer-events-none w-[74%] sm:w-[70%]" : "z-10 w-[70%] sm:w-[65%]"} pr-2 h-full mr-auto`}>
        <h3
          style={{ fontFamily: 'var(--font-mukta), Tahoma, sans-serif' }}
          className="text-[18px] sm:text-[20px] font-black text-navy dark:text-slate-100 tracking-tight leading-snug mb-1 transition-colors duration-400 ease-out group-hover:text-accent dark:group-hover:text-blue-400 line-clamp-4 capitalize"
        >
          {title}
        </h3>
        {subtitle && (
          <p className="text-[12px] sm:text-[13px] text-text-muted dark:text-slate-400 font-medium leading-snug">
            {subtitle}
          </p>
        )}
        {hasSubOptions && subOptions && (
          <ul className="mt-2.5 flex flex-wrap gap-1.5 pointer-events-auto" aria-label={typeof title === "string" ? `${title} उप-वर्गहरू` : "उप-वर्गहरू"}>
            {subOptions.map((sub) => (
              <li key={sub.href}>
                <Link
                  href={sub.href}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-slate-100/95 dark:bg-zinc-800/95 text-navy dark:text-slate-200 border border-black/10 dark:border-white/10 hover:bg-accent hover:text-white hover:border-accent dark:hover:bg-accent dark:hover:text-white dark:hover:border-accent transition-colors font-nepali focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="w-1 h-1 rounded-full bg-current opacity-70" aria-hidden="true" />
                  <span>{sub.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  if (hasSubOptions) {
    return <div className="group block h-full rounded-2xl relative">{cardInner}</div>;
  }

  return (
    <Link href={href} prefetch={false} className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy dark:focus-visible:ring-blue-500/50 rounded-2xl">
      {cardInner}
    </Link>
  );
}
