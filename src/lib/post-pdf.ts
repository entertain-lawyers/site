import { htmlToText } from './html';
import { isSafeAssetUrl } from './url-validation';

export type PostPublishMode = 'PDF' | 'WRITE' | 'BOTH';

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

/**
 * Builds the canonical HTML paragraph linking to an attached PDF document.
 */
export function buildPdfAttachmentHtml(url: string, lang: 'en' | 'ne'): string {
  const safeUrl = url.trim().replace(/"/g, '&quot;');
  const label =
    lang === 'ne'
      ? '📄 PDF कागजात हेर्नुहोस् / डाउनलोड गर्नुहोस्'
      : '📄 View / Download PDF Document';
  return `<p><a href="${safeUrl}" target="_blank" rel="noopener noreferrer"><strong>${label}</strong></a></p>`;
}

/**
 * Removes standalone PDF attachment link paragraphs (<p><a href="...pdf">...</a></p>)
 * from HTML so editors can manage the PDF via the dedicated upload control without
 * seeing duplicate link lines in the rich-text editor.
 */
export function stripPdfAttachmentParagraphs(html: string): string {
  if (!html) return '';
  const standalonePdfParagraphRegex =
    /<p\b[^>]*>\s*<a\b[^>]*href=["'][^"']+\.pdf(?:[?#][^"']*)?["'][^>]*>[\s\S]*?<\/a>\s*<\/p>/gi;
  return html.replace(standalonePdfParagraphRegex, '').trim();
}

/**
 * Determines the initial publishing mode, attached PDF URL, and remaining written HTML
 * when loading an existing post for editing.
 */
export function detectInitialPostPublishState(html: string): {
  mode: PostPublishMode;
  pdfUrl: string;
  writtenHtml: string;
} {
  const pdfUrls = extractPdfUrlsFromHtml(html);
  if (pdfUrls.length === 0) {
    return { mode: 'WRITE', pdfUrl: '', writtenHtml: html };
  }

  const remainingHtml = stripPdfAttachmentParagraphs(html);
  const hasWrittenBody = Boolean(htmlToText(remainingHtml) || /<img\b/i.test(remainingHtml));

  if (hasWrittenBody) {
    return { mode: 'BOTH', pdfUrl: pdfUrls[0], writtenHtml: remainingHtml };
  }

  return { mode: 'PDF', pdfUrl: pdfUrls[0], writtenHtml: '' };
}

/**
 * Composes final WordPress article HTML according to the chosen publishing mode.
 */
export function composePostContentWithPdf(
  writtenHtml: string,
  pdfUrl: string,
  mode: PostPublishMode,
  lang: 'en' | 'ne'
): string {
  const trimmedPdf = pdfUrl.trim();
  const cleanWritten = stripPdfAttachmentParagraphs(writtenHtml);

  if (mode === 'PDF') {
    return trimmedPdf ? buildPdfAttachmentHtml(trimmedPdf, lang) : '';
  }

  if (mode === 'BOTH') {
    if (!trimmedPdf) return cleanWritten;
    const block = buildPdfAttachmentHtml(trimmedPdf, lang);
    return cleanWritten ? `${cleanWritten}${block}` : block;
  }

  return cleanWritten || writtenHtml;
}
