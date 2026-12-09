import { notFound } from 'next/navigation';
import { maybeRedirectFromRules } from '@/lib/redirects';

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

const SCANNER_PREFIXES = ['/.env', '/.git', '/wp-admin', '/wp-includes', '/wp-content', '/cgi-bin'];
const SCANNER_EXTENSION_RE = /\.(?:php|asp|aspx|jsp|cgi|env|git|sql|bak|swp|yml|yaml|ini|log)$/i;

function isObviousScannerPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  if (SCANNER_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`))) {
    return true;
  }
  return SCANNER_EXTENSION_RE.test(lower);
}

/**
 * Fallback catch-all for unmatched public paths so legacy WordPress slugs
 * stored in the Redirect table still 301/302 redirect without invoking Fluid
 * Compute proxy middleware on every public request.
 */
export default async function LegacyRedirectCatchAllPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const pathname = `/${slug.map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  }).join('/')}`;

  if (isObviousScannerPath(pathname)) {
    notFound();
  }

  await maybeRedirectFromRules(pathname);
  notFound();
}
