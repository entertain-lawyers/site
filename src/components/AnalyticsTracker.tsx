'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * First-party page-view tracker. Sends one PAGE_VIEW event to
 * /api/analytics/view per pathname per browsing session (sessionStorage
 * dedupe) — no cookies, no third parties, no fingerprinting. Skipped on
 * /admin routes so the team's own dashboard work never skews traffic stats.
 *
 * Volume stays bounded end-to-end: client dedupe + server rate limit + a
 * single small POST per navigation.
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    // Skip automated browsers/crawlers so synthetic checks do not inflate DB/compute load.
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;

    const key = `av:${pathname}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      // Storage unavailable (private mode quirks) → still count after settle delay.
    }

    const timer = window.setTimeout(() => {
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
      } catch {
        // ignore storage quirks
      }

      try {
        fetch('/api/analytics/view', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'PAGE_VIEW', url: pathname }),
          keepalive: true,
        }).catch(() => {
          // Telemetry must never disturb the visitor.
        });
      } catch {
        // ignore
      }
    }, 1500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
