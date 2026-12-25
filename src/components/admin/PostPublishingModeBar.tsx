'use client';

import { UploadCloud, PenTool, Files } from 'lucide-react';
import PdfUpload from './PdfUpload';
import type { PostPublishMode } from '@/lib/post-pdf';

const MODE_OPTIONS: Array<{
  id: PostPublishMode;
  title: string;
  badge: string;
  descriptionEn: string;
  descriptionNe: string;
  icon: typeof UploadCloud;
}> = [
  {
    id: 'PDF',
    title: 'Upload PDF Document',
    badge: 'PDF',
    descriptionEn: 'Attach a downloadable PDF document or link directly.',
    descriptionNe: 'कागजात / फैसला वा नजिरको PDF फाइल मात्र अपलोड गर्नुहोस्।',
    icon: UploadCloud,
  },
  {
    id: 'WRITE',
    title: 'Write Online Post',
    badge: 'Editor',
    descriptionEn: 'Draft rich-text content with English & Nepali fonts and formatting.',
    descriptionNe: 'नेपाली र अंग्रेजी फन्टमा सिधै लेख वा फैसला टाइप गर्नुहोस्।',
    icon: PenTool,
  },
  {
    id: 'BOTH',
    title: 'Both (PDF + Write)',
    badge: 'Both',
    descriptionEn: 'Write article text / summary and attach a downloadable PDF.',
    descriptionNe: 'लेख वा सारांश लेख्नुहोस् र साथै डाउनलोड गर्न मिल्ने PDF पनि राख्नुहोस्।',
    icon: Files,
  },
];

export function PostPublishingModeBar({
  mode,
  onChange,
  lang,
}: {
  mode: PostPublishMode;
  onChange: (nextMode: PostPublishMode) => void;
  lang: 'en' | 'ne';
}) {
  return (
    <div className="mb-8 rounded-2xl border border-black/5 bg-slate-50/80 p-3 sm:p-4 dark:border-white/10 dark:bg-zinc-900/50">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span
            id="post-publish-mode-label"
            className="text-[11px] font-bold uppercase tracking-wider text-text-muted dark:text-zinc-400"
          >
            Choose Publishing Mode
          </span>
          <span className="text-xs text-text-secondary">
            {lang === 'ne'
              ? 'PDF अपलोड, अनलाइन लेख, वा दुवैमध्ये एक छान्नुहोस्'
              : 'Select whether you are uploading a PDF document, writing directly, or both'}
          </span>
        </div>

        <div
          role="group"
          aria-labelledby="post-publish-mode-label"
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange(option.id)}
                aria-pressed={isSelected}
                className={`group relative flex items-start gap-3.5 p-3.5 sm:p-4 rounded-xl border text-left transition-all touch-manipulation ${
                  isSelected
                    ? 'border-accent bg-white dark:bg-zinc-900 shadow-sm ring-2 ring-accent/30'
                    : 'border-black/10 dark:border-white/10 bg-white/70 dark:bg-zinc-900/50 hover:bg-white dark:hover:bg-zinc-900 text-text-secondary hover:text-navy dark:hover:text-white'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isSelected
                      ? 'bg-accent text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-zinc-800 text-text-muted group-hover:text-accent'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy dark:text-white">{option.title}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0 ${
                        isSelected
                          ? 'bg-accent/10 text-accent dark:bg-accent/20'
                          : 'bg-slate-100 text-text-muted dark:bg-zinc-800'
                      }`}
                    >
                      {option.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-text-secondary leading-relaxed">
                    {lang === 'ne' ? option.descriptionNe : option.descriptionEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PostPdfUploadCard({
  value,
  onChange,
  lang,
}: {
  value: string;
  onChange: (url: string) => void;
  lang: 'en' | 'ne';
}) {
  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm space-y-3">
      <PdfUpload
        value={value}
        onChange={(url) => onChange(url)}
        label={lang === 'ne' ? 'Upload PDF Document (कागजात PDF)' : 'Upload PDF Document'}
        helperText={
          lang === 'ne'
            ? '५० MB सम्मको PDF फाइल अपलोड गर्नुहोस् वा External URL छान्नुहोस्।'
            : 'Upload a PDF file (up to 50MB) or switch to External URL.'
        }
      />
    </div>
  );
}
