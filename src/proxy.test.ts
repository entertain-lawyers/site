import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import { config } from './proxy';

const require = createRequire(import.meta.url);
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp') as {
  pathToRegexp: (pattern: string) => RegExp;
};

/**
 * Verifies that `proxy.ts` only matches protected authenticated routes and
 * never executes in Fluid Compute for public pages, crawlers, or static media.
 */
describe('Middleware Matcher (proxy.ts config)', () => {
  const matchers = config.matcher.map((pattern) => pathToRegexp(pattern));
  const matchesProxy = (pathname: string) => matchers.some((re) => re.test(pathname));

  it('matches all protected application routes and their nested subpaths', () => {
    const protectedPaths = [
      '/admin',
      '/admin/posts',
      '/admin/users/123',
      '/dashboard',
      '/dashboard/billing',
      '/read/resource-123',
      '/profile',
      '/profile/settings',
    ];

    for (const path of protectedPaths) {
      expect(matchesProxy(path)).toBe(true);
    }
  });

  it('does NOT match sibling prefixes like /admins or /reader', () => {
    expect(matchesProxy('/admins')).toBe(false);
    expect(matchesProxy('/reader')).toBe(false);
  });

  it('excludes public pages so they are served statically / via ISR from CDN', () => {
    expect(matchesProxy('/')).toBe(false);
    expect(matchesProxy('/news')).toBe(false);
    expect(matchesProxy('/blogs/post-1')).toBe(false);
    expect(matchesProxy('/study')).toBe(false);
    expect(matchesProxy('/nepali')).toBe(false);
    expect(matchesProxy('/login')).toBe(false);
  });

  it('excludes static Next.js files, SEO files, and media paths', () => {
    expect(matchesProxy('/_next/static/chunks/main-123.js')).toBe(false);
    expect(matchesProxy('/_next/image')).toBe(false);
    expect(matchesProxy('/favicon.ico')).toBe(false);
    expect(matchesProxy('/icon.png')).toBe(false);
    expect(matchesProxy('/apple-icon.png')).toBe(false);
    expect(matchesProxy('/logo-round.png')).toBe(false);
    expect(matchesProxy('/logo.jpg')).toBe(false);
    expect(matchesProxy('/robots.txt')).toBe(false);
    expect(matchesProxy('/sitemap.xml')).toBe(false);
    expect(matchesProxy('/manifest.webmanifest')).toBe(false);
    expect(matchesProxy('/pdf.worker.min.mjs')).toBe(false);
    expect(matchesProxy('/images/hero.png')).toBe(false);
    expect(matchesProxy('/sounds/click.mp3')).toBe(false);
    expect(matchesProxy('/wp-content/uploads/2023/test.jpg')).toBe(false);
    expect(matchesProxy('/nepali/wp-content/uploads/2023/test.jpg')).toBe(false);
  });

  it('excludes static asset extensions and API routes', () => {
    expect(matchesProxy('/image.png')).toBe(false);
    expect(matchesProxy('/icon.svg')).toBe(false);
    expect(matchesProxy('/font.woff2')).toBe(false);
    expect(matchesProxy('/audio.mp3')).toBe(false);
    expect(matchesProxy('/api/auth/session')).toBe(false);
    expect(matchesProxy('/api/reactions')).toBe(false);
  });
});