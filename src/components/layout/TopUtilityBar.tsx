'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Locale, Dictionary, getDictionaryForLocale } from '@/lib/i18n-dict';
import { formatBSDate } from '@/lib/nepali-date';
import { Sun, Moon, Globe, Clock, Loader2 } from 'lucide-react';
import { SwapFade } from '@/components/motion/primitives';

interface TopUtilityBarProps {
  locale: Locale;
  dict: Dictionary;
}

const emptySubscribe = () => () => {};

export default function TopUtilityBar({ locale, dict }: TopUtilityBarProps) {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const effectiveLocale: Locale = pathname?.startsWith('/nepali') ? 'ne' : locale;
  const effectiveDict = effectiveLocale === locale ? dict : getDictionaryForLocale(effectiveLocale);

  const [dateStr, setDateStr] = useState('');
  const [pendingFromPath, setPendingFromPath] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const isNepaliMode = effectiveLocale === 'ne';
  const isPending = pendingFromPath !== null && pendingFromPath === (pathname ?? '/');

  useEffect(() => {
    document.documentElement.lang = effectiveLocale;

    // Determine initial theme from HTML attribute set by the layout script
    const currentTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
    if (currentTheme) {
      document.documentElement.classList.toggle('dark', currentTheme === 'dark');
    }

    // Set date and time
    const updateDateTime = () => {
      const nepalTimeDate = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }));

      const timeOptions: Intl.DateTimeFormatOptions = {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      };
      const timeStr = nepalTimeDate.toLocaleTimeString('en-US', timeOptions) + ' (NPT)';

      if (effectiveLocale === 'ne') {
        setDateStr(`${effectiveDict.dateLabel || 'मिति'}: ${formatBSDate(nepalTimeDate)} • ${timeStr}`);
      } else {
        const formattedEnDate = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Kathmandu',
          weekday: 'short',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(nepalTimeDate);
        setDateStr(`${formattedEnDate} • ${timeStr}`);
      }
    };

    const initTimer = window.setTimeout(() => {
      if (currentTheme) setTheme(currentTheme);
      updateDateTime();
    }, 0);
    const interval = setInterval(updateDateTime, 60000); // Update every minute
    return () => {
      window.clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [effectiveLocale, effectiveDict?.dateLabel]);

  // Hide on /admin routes where the admin panel has its own navigation/theme controls
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const handleLanguageToggle = () => {
    setPendingFromPath(pathname ?? '/');
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    localStorage.setItem('theme', newTheme);
  };

  return (
    <div className="bg-gradient-to-r from-navy-dark via-[#1a2942] to-navy-dark dark:from-black dark:via-zinc-950 dark:to-black text-white border-b border-white/10 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.3)] relative z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 min-h-[44px] flex items-center justify-between text-[11px] sm:text-xs font-medium tracking-wide">

        {/* Left: Date + Time */}
        <div className="flex items-center gap-2.5 bg-white text-black dark:bg-zinc-900 dark:text-zinc-200 dark:border dark:border-white/10 px-3.5 py-1.5 rounded-full shadow-sm transition-all duration-300 hover:bg-gray-100 dark:hover:bg-zinc-800 text-[12px] sm:text-[13px]">
          <Clock className="w-4 h-4 text-accent" />
          <div className="flex items-center gap-2">
            <time className="hidden sm:block font-bold tracking-wide" suppressHydrationWarning>
              {mounted ? dateStr.split('•')[0].trim() : '...'}
            </time>
            <span className="hidden sm:block text-gray-400">•</span>
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <time className="font-extrabold tracking-wide" suppressHydrationWarning>
                {mounted ? dateStr.split('•')[1]?.trim() : '...'}
              </time>
            </div>
          </div>
        </div>

        {/* Right: Theme Toggle, Language Switch & Brand */}
        <div className="flex items-center h-full gap-1 sm:gap-3">

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-full bg-white text-navy-dark dark:bg-zinc-900 dark:text-zinc-200 dark:border dark:border-white/10 hover:bg-blue-600 hover:text-white dark:hover:bg-accent dark:hover:border-accent dark:hover:text-white transition-all duration-300 focus:outline-none shadow-sm"
            style={{ opacity: mounted ? 1 : 0 }}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Night Study Mode' : 'Light Mode'}
          >
            <SwapFade id={theme} className="flex">
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </SwapFade>
            <span className="font-bold hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>

          {/* Language Switch */}
          <Link
            href={isNepaliMode ? '/' : '/nepali'}
            onClick={handleLanguageToggle}
            className={`flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-full bg-white text-navy-dark dark:bg-zinc-900 dark:text-zinc-200 dark:border dark:border-white/10 hover:bg-red-700 hover:text-white dark:hover:bg-red-700 dark:hover:border-red-700 dark:hover:text-white transition-all duration-300 focus:outline-none shadow-sm ${isPending ? 'opacity-80' : ''}`}
            aria-label={`Switch to ${isNepaliMode ? 'English' : 'Nepali'} language`}
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin text-current" />
            ) : (
              <Globe className="w-3.5 h-3.5" />
            )}
            <span className="font-bold">{isPending ? 'SWITCHING...' : (isNepaliMode ? 'ENGLISH' : 'NEPALI')}</span>
          </Link>

        </div>
      </div>
    </div>
  );
}
