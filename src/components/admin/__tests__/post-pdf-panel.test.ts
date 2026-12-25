import { describe, it, expect } from 'vitest';
import { appendPdfLinkToHtml } from '../PostPdfPanel';
import { sanitizeHtml } from '@/lib/sanitize';

describe('appendPdfLinkToHtml', () => {
  it('appends a Nepali PDF link that survives sanitizeHtml', () => {
    const html = appendPdfLinkToHtml('<p>ऐनको विवरण</p>', '/api/media/editorial/acts/2026-12-25-doc.pdf', 'ne');
    const clean = sanitizeHtml(html);

    expect(clean).toContain('href="/api/media/editorial/acts/2026-12-25-doc.pdf"');
    expect(clean).toContain('PDF कागजात हेर्नुहोस् / डाउनलोड गर्नुहोस्');
    expect(clean).toContain('ऐनको विवरण');
  });

  it('appends an English PDF link that survives sanitizeHtml', () => {
    const html = appendPdfLinkToHtml('', 'https://lawcommission.gov.np/act.pdf', 'en');
    const clean = sanitizeHtml(html);

    expect(clean).toContain('href="https://lawcommission.gov.np/act.pdf"');
    expect(clean).toContain('View / Download PDF Document');
  });
});
