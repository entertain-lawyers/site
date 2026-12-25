import { describe, it, expect } from 'vitest';
import {
  extractPdfUrlsFromHtml,
  detectInitialPostPublishState,
  composePostContentWithPdf,
  buildPdfAttachmentHtml,
} from '../post-pdf';

describe('post-pdf helpers', () => {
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

  it('detects PDF-only, WRITE-only, and BOTH publishing states cleanly', () => {
    const pdfOnly = buildPdfAttachmentHtml('/api/media/editorial/acts/najir.pdf', 'ne');
    expect(detectInitialPostPublishState(pdfOnly)).toEqual({
      mode: 'PDF',
      pdfUrl: '/api/media/editorial/acts/najir.pdf',
      writtenHtml: '',
    });

    const writtenOnly = '<p>पूर्ण फैसलाको विवरण यहाँ छ।</p>';
    expect(detectInitialPostPublishState(writtenOnly)).toEqual({
      mode: 'WRITE',
      pdfUrl: '',
      writtenHtml: writtenOnly,
    });

    const both = `<p>पूर्ण फैसलाको विवरण यहाँ छ।</p>${pdfOnly}`;
    expect(detectInitialPostPublishState(both)).toEqual({
      mode: 'BOTH',
      pdfUrl: '/api/media/editorial/acts/najir.pdf',
      writtenHtml: '<p>पूर्ण फैसलाको विवरण यहाँ छ।</p>',
    });
  });

  it('composes clean HTML for PDF, WRITE, and BOTH modes without duplicating PDF links', () => {
    const pdfUrl = '/api/media/editorial/acts/faisla.pdf';
    const pdfOnlyHtml = composePostContentWithPdf('<p>Ignored prose</p>', pdfUrl, 'PDF', 'ne');
    expect(extractPdfUrlsFromHtml(pdfOnlyHtml)).toEqual([pdfUrl]);
    expect(pdfOnlyHtml).not.toContain('Ignored prose');

    const bothHtml = composePostContentWithPdf(`<p>लेख पाठ</p>${buildPdfAttachmentHtml(pdfUrl, 'ne')}`, pdfUrl, 'BOTH', 'ne');
    expect(extractPdfUrlsFromHtml(bothHtml)).toEqual([pdfUrl]);
    expect(bothHtml.match(/faisla\.pdf/g)?.length).toBe(1);
    expect(bothHtml).toContain('<p>लेख पाठ</p>');

    const writeHtml = composePostContentWithPdf('<p>केवल लेख</p>', pdfUrl, 'WRITE', 'ne');
    expect(writeHtml).toBe('<p>केवल लेख</p>');
  });
});
