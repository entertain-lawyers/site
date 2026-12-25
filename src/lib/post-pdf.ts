import { isSafeAssetUrl } from './url-validation';

/**
 * Extracts unique, safe PDF document URLs from post HTML content
 * (e.g. uploaded /api/media/editorial/acts/...pdf, /uploads/...pdf, or external .pdf links).
 */
export function extractPdfUrlsFromHtml(html: string): string[] {
  if (!html) return [];
  const urls: string[] = [];
  const seen = new Set<string>();
  const hrefRegex = /href=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;

  while ((match = hrefRegex.exec(html)) !== null) {
    const raw = match[1]?.trim();
    if (!raw || seen.has(raw) || !isSafeAssetUrl(raw)) continue;

    const cleanPath = raw.split('?')[0]?.split('#')[0]?.toLowerCase() ?? '';
    if (cleanPath.endsWith('.pdf')) {
      seen.add(raw);
      urls.push(raw);
    }
  }

  return urls;
}
