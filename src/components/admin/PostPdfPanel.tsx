'use client';

import React, { useState } from 'react';
import { FilePlus2, Check } from 'lucide-react';
import PdfUpload from './PdfUpload';

interface PostPdfPanelProps {
  lang: 'en' | 'ne';
  onInsertPdf: (url: string) => void;
}

export function appendPdfLinkToHtml(currentHtml: string, url: string, lang: 'en' | 'ne'): string {
  const safeUrl = url.replace(/"/g, '&quot;');
  const label =
    lang === 'ne'
      ? '📄 PDF कागजात हेर्नुहोस् / डाउनलोड गर्नुहोस्'
      : '📄 View / Download PDF Document';
  const block = `<p><a href="${safeUrl}" target="_blank" rel="noopener noreferrer"><strong>${label}</strong></a></p>`;
  return currentHtml.trim() ? `${currentHtml}${block}` : block;
}

export default function PostPdfPanel({ lang, onInsertPdf }: PostPdfPanelProps) {
  const [pdfUrl, setPdfUrl] = useState('');
  const [insertedUrl, setInsertedUrl] = useState('');

  const handleChange = (url: string, size?: number) => {
    setPdfUrl(url);
    // Automatically insert into post content when a new file finishes uploading
    // (file upload passes `size`; external URL typing passes `undefined`).
    if (url && size !== undefined) {
      onInsertPdf(url);
      setInsertedUrl(url);
    }
    if (!url) {
      setInsertedUrl('');
    }
  };

  const handleManualInsert = () => {
    if (!pdfUrl.trim()) return;
    onInsertPdf(pdfUrl.trim());
    setInsertedUrl(pdfUrl.trim());
  };

  const isInserted = Boolean(pdfUrl && insertedUrl === pdfUrl);

  return (
    <div className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-2xl border border-black/5 dark:border-white/5 space-y-4">
      <div className="border-b border-black/5 dark:border-white/10 pb-3">
        <h3 className="font-bold text-navy dark:text-white">
          {lang === 'ne' ? 'PDF Attachment (कागजात / ऐन PDF)' : 'PDF Attachment'}
        </h3>
        <p className="text-xs text-text-muted mt-1">
          {lang === 'ne'
            ? 'Upload a PDF (up to 50MB) to automatically attach a View/Download link inside the Nepali post.'
            : 'Upload a PDF (up to 50MB) or paste a PDF URL to insert a View/Download link into the post.'}
        </p>
      </div>

      <PdfUpload
        value={pdfUrl}
        onChange={handleChange}
        label={lang === 'ne' ? 'Upload PDF Document' : 'PDF Document'}
        helperText="Upload a PDF (up to 50MB) or switch to External URL."
      />

      {pdfUrl && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleManualInsert}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-accent/10 text-accent hover:bg-accent/20 dark:text-accent-light transition-colors"
          >
            {isInserted ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {lang === 'ne' ? 'Inserted in Post (Insert Again)' : 'Inserted in Post (Insert Again)'}
              </>
            ) : (
              <>
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                Insert PDF Link into Post
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
