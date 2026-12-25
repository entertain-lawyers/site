import { describe, it, expect } from 'vitest';
import { extractPdfUrlsFromHtml } from '../post-pdf';

describe('extractPdfUrlsFromHtml', () => {
  it('extracts unique safe PDF links from post HTML', () => {
    const html = `
      <p>फैसलाको सारांश यहाँ छ।</p>
      <p><a href="/api/media/editorial/acts/2026-12-25-faisla.pdf" target="_blank">View PDF</a></p>
      <p><a href="/api/media/editorial/acts/2026-12-25-faisla.pdf">Duplicate</a></p>
      <p><a href="https://supremecourt.gov.np/doc/najir.pdf?download=1">External PDF</a></p>
      <p><a href="https://example.com/article">Non-PDF Link</a></p>
      <p><a href="javascript:alert(1).pdf">Unsafe Link</a></p>
    `;

    expect(extractPdfUrlsFromHtml(html)).toEqual([
      '/api/media/editorial/acts/2026-12-25-faisla.pdf',
      'https://supremecourt.gov.np/doc/najir.pdf?download=1',
    ]);
  });

  it('returns empty array for empty or non-PDF content', () => {
    expect(extractPdfUrlsFromHtml('')).toEqual([]);
    expect(extractPdfUrlsFromHtml('<p>Written article only</p>')).toEqual([]);
  });
});
