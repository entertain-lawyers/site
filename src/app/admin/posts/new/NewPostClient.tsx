'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, CheckCircle2, ExternalLink } from 'lucide-react';
import dynamic from 'next/dynamic';

const RichTextEditor = dynamic(() => import('@/components/editor/RichTextEditor'), {
  loading: () => <div className="h-96 w-full rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-border animate-pulse" />
});
import WordPressCredentialsNotice from '@/components/admin/WordPressCredentialsNotice';
import FeaturedImagePanel from '@/components/admin/FeaturedImagePanel';
import { PostPublishingModeBar, PostPdfUploadCard } from '@/components/admin/PostPublishingModeBar';
import AuthorSelect from '@/components/admin/AuthorSelect';
import type { AuthorOption } from '@/lib/content-authors';
import type { FeaturedImageSelection } from '@/lib/wordpress-media';
import { createPostAction } from '@/modules/admin/admin-post.actions';
import { writePostPreviewDraft, type PostType } from '@/lib/post-preview';
import { editorHtmlToArticleHtml } from '@/lib/editor-html';
import { htmlToText } from '@/lib/html';
import { composePostContentWithPdf, type PostPublishMode } from '@/lib/post-pdf';
import { isSafeAssetUrl } from '@/lib/url-validation';
import NepaliSubCategoryPicker from '@/components/admin/NepaliSubCategoryPicker';
import {
  getSubCategoryDef,
  isValidSubCategoryForType,
  type NepaliSubCategoryKey,
} from '@/lib/nepali-subcategories';
import { AnimatePresence, Appear, MotionButton } from '@/components/motion/primitives';

const POST_TYPE_LABELS: Record<string, string> = {
  NEWS: 'NEWS',
  BLOG: 'BLOG',
  OPINION: 'OPINION',
  FACT: 'FACT',
  PERSONALITY: 'PERSONALITY',
  NEPALI_SAMANYA_SAMACHAR: 'सामान्य समाचार',
  NEPALI_ADALAT_SAMACHAR: 'अदालत समाचार',
  NEPALI_MUKHYA_SAMACHAR: 'मुख्य फैसला',
  NEPALI_NAJIRHARU: 'नजिरहरु',
  NEPALI_AIN_KANUN: 'ऐन तथा कानून',
  NEPALI_BLOG_BICHAR: 'ब्लग, बिचार, अन्य',
};

const ENGLISH_POST_TYPES: Array<[PostType, string]> = [
  ['NEWS', 'News'],
  ['BLOG', 'Blog'],
  ['OPINION', 'Opinion'],
  ['FACT', 'Historical Fact'],
  ['PERSONALITY', 'Legal Personality'],
];

const NEPALI_POST_TYPES: Array<[PostType, string]> = [
  ['NEPALI_SAMANYA_SAMACHAR', 'सामान्य समाचार (General News)'],
  ['NEPALI_ADALAT_SAMACHAR', 'अदालत समाचार (Court News)'],
  ['NEPALI_MUKHYA_SAMACHAR', 'मुख्य फैसला (Major Decisions — Written / PDF)'],
  ['NEPALI_NAJIRHARU', 'नजिरहरु (Precedents — Written / PDF)'],
  ['NEPALI_AIN_KANUN', 'ऐन तथा कानून (Legacy WP Post)'],
  ['NEPALI_BLOG_BICHAR', 'ब्लग, बिचार, अन्य (Blog & Opinion)'],
];

export default function NewPostClient({
  defaultLang = 'en',
  defaultType,
  defaultSubCategory,
  nepaliOnly = false,
  backHref,
  editBasePath = '/admin/posts',
  canSave = true,
  uploadBlockedReasons = { en: null, ne: null },
  authors = [],
  authorMappingAvailable = true,
  defaultAuthorId = '',
}: {
  defaultLang?: 'en' | 'ne';
  defaultType?: PostType;
  defaultSubCategory?: NepaliSubCategoryKey;
  nepaliOnly?: boolean;
  backHref?: string;
  editBasePath?: string;
  canSave?: boolean;
  uploadBlockedReasons?: Record<'en' | 'ne', string | null>;
  authors?: AuthorOption[];
  authorMappingAvailable?: boolean;
  defaultAuthorId?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [publishedPost, setPublishedPost] = useState<{ id: string; url?: string; isPublished: boolean } | null>(null);

  const resolvedBackHref =
    backHref ?? (nepaliOnly ? '/admin/nepali/posts' : defaultLang === 'ne' ? '/admin/posts?lang=ne' : '/admin/posts');

  const initialType: PostType =
    defaultType || (defaultLang === 'ne' || nepaliOnly ? 'NEPALI_SAMANYA_SAMACHAR' : 'NEWS');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<PostType>(initialType);
  const [subCategory, setSubCategory] = useState<NepaliSubCategoryKey | ''>(() =>
    defaultSubCategory && isValidSubCategoryForType(defaultSubCategory, initialType)
      ? defaultSubCategory
      : ''
  );
  const [content, setContent] = useState('');
  const [publishMode, setPublishMode] = useState<PostPublishMode>(() =>
    initialType === 'NEPALI_MUKHYA_SAMACHAR' || initialType === 'NEPALI_NAJIRHARU' ? 'PDF' : 'WRITE'
  );
  const [pdfUrl, setPdfUrl] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [featuredImage, setFeaturedImage] = useState<FeaturedImageSelection | null>(null);
  const [featuredNotice, setFeaturedNotice] = useState<string | null>(null);
  const [authorUserId, setAuthorUserId] = useState(defaultAuthorId);

  // The post is created in the WordPress install its type belongs to, and a
  // media id only exists in that install's library.
  const lang = type.startsWith('NEPALI_') ? 'ne' : 'en';
  const effectiveMode: PostPublishMode = lang === 'ne' ? publishMode : 'WRITE';
  const activeSubDef = subCategory ? getSubCategoryDef(subCategory) : null;

  // Authors/editors from User Management and Roles (Admin & Editor)
  const authorOptions = authors;
  const selectedAuthorId = authorOptions.some((author) => author.id === authorUserId)
    ? authorUserId
    : '';
  const selectedAuthor = authorOptions.find((author) => author.id === selectedAuthorId);
  const isSelectedAuthorLinked = Boolean(
    lang === 'ne' ? selectedAuthor?.wpAuthorIdNe : selectedAuthor?.wpAuthorIdEn
  );
  const currentUser = authors.find((author) => author.id === defaultAuthorId);
  const currentUserIsLinked = Boolean(
    lang === 'ne' ? currentUser?.wpAuthorIdNe : currentUser?.wpAuthorIdEn
  );

  const changeType = (next: PostType) => {
    const nextLang = next.startsWith('NEPALI_') ? 'ne' : 'en';
    if (featuredImage && featuredImage.lang !== nextLang) {
      setFeaturedImage(null);
      setFeaturedNotice(
        `The featured image was removed because it belongs to the ${featuredImage.lang === 'ne' ? 'Nepali' : 'English'} Media Library. Choose one from the ${nextLang === 'ne' ? 'Nepali' : 'English'} library.`
      );
    }
    if (!isValidSubCategoryForType(subCategory, next)) {
      setSubCategory('');
    }
    if (nextLang !== 'ne') {
      setPublishMode('WRITE');
    } else if (
      (next === 'NEPALI_MUKHYA_SAMACHAR' || next === 'NEPALI_NAJIRHARU') &&
      !htmlToText(content) &&
      !pdfUrl.trim()
    ) {
      setPublishMode('PDF');
    }
    setType(next);
  };

  const changeFeaturedImage = (next: FeaturedImageSelection | null) => {
    setFeaturedNotice(null);
    setFeaturedImage(next);
  };

  const handlePreview = () => {
    // Eyebrow label mirrors the real detail pages (Nepali types show
    // their Nepali labels; English types show NEWS/BLOG/…).
    const selectedAuthorObj = authors.find((a) => a.id === selectedAuthorId) || null;
    const previewHtml = composePostContentWithPdf(
      editorHtmlToArticleHtml(content),
      pdfUrl,
      effectiveMode,
      lang
    );
    const previewTypeLabel = activeSubDef
      ? `${POST_TYPE_LABELS[type] || type} • ${activeSubDef.label}`
      : (POST_TYPE_LABELS[type] || type);
    writePostPreviewDraft({
      contentType: 'POST',
      title: title || 'Untitled Draft',
      content: previewHtml,
      type: previewTypeLabel,
      featuredImage: featuredImage?.url ?? null,
      editorUrl: `/admin/posts/new${defaultLang === 'ne' ? '?lang=ne' : ''}`,
      author: selectedAuthorObj ? {
        id: selectedAuthorObj.id,
        name: selectedAuthorObj.name,
        email: selectedAuthorObj.email,
        image: selectedAuthorObj.image,
        bio: selectedAuthorObj.bio,
        website: selectedAuthorObj.website,
        role: selectedAuthorObj.role,
      } : null,
    });
    window.open('/preview', 'el-post-preview')?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPdf = pdfUrl.trim();
    const hasWritten = Boolean(
      htmlToText(content) || /<img\b/i.test(content) || /<a\b[^>]*href=/i.test(content)
    );

    if ((effectiveMode === 'PDF' || effectiveMode === 'BOTH') && !trimmedPdf) {
      setError('Please upload a PDF document or enter an external PDF URL.');
      return;
    }
    if ((effectiveMode === 'PDF' || effectiveMode === 'BOTH') && trimmedPdf && !isSafeAssetUrl(trimmedPdf)) {
      setError('Please provide a valid http(s) or uploaded PDF URL.');
      return;
    }
    if ((effectiveMode === 'WRITE' || effectiveMode === 'BOTH') && !hasWritten) {
      setError(
        effectiveMode === 'BOTH'
          ? 'Please write article content or switch to "Upload PDF Document" mode.'
          : 'Content cannot be empty.'
      );
      return;
    }

    setLoading(true);
    setError('');

    try {
      const finalHtml = composePostContentWithPdf(
        editorHtmlToArticleHtml(content),
        trimmedPdf,
        effectiveMode,
        lang
      );
      const validSub = subCategory && isValidSubCategoryForType(subCategory, type) ? subCategory : undefined;
      const res = await createPostAction({
        title,
        type,
        ...(validSub ? { subCategory: validSub } : {}),
        content: finalHtml,
        isPublished,
        ...(selectedAuthorId ? { authorUserId: selectedAuthorId } : {}),
        ...(featuredImage && featuredImage.lang === lang ? { featuredMediaId: featuredImage.id } : {}),
      });

      if (!res.success) {
        throw new Error(res.error || 'Failed to create post');
      }

      setPublishedPost({
        id: res.data.id,
        url: res.data.url,
        isPublished: isPublished || res.data.status === 'publish',
      });
      setLoading(false);

      // Update URL to edit mode so continuing to edit doesn't duplicate the post
      if (typeof window !== 'undefined') {
        const suffix = editBasePath === '/admin/posts' ? `?lang=${lang}` : '';
        window.history.replaceState(null, '', `${editBasePath}/${res.data.id}/edit${suffix}`);
      }
    } catch (err) {
      setError((err as Error).message || 'An unexpected error occurred');
      setLoading(false);
    }
  };

  const supportsPdfAndWritten = type === 'NEPALI_MUKHYA_SAMACHAR' || type === 'NEPALI_NAJIRHARU';

  return (
    <div className="admin-editor-page py-10 px-4 sm:px-6 lg:px-8 max-w-[1360px] mx-auto w-full flex-1 flex flex-col min-h-[calc(100vh-2.5rem)]">
      <div className="mb-10 shrink-0">
        <Link href={resolvedBackHref} className="inline-flex items-center text-sm font-bold text-text-secondary hover:text-accent mb-6 transition-colors group">
          <svg className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          {nepaliOnly ? 'Back to Nepali Posts (नेपाली लेख)' : 'Back to Posts'}
        </Link>
        <h1 className="text-3xl font-extrabold text-navy dark:text-white tracking-tight">
          {nepaliOnly ? 'नयाँ नेपाली सामग्री थप्नुहोस् (Create Nepali Post)' : 'Create New Post'}
        </h1>
      </div>

      {!canSave && <WordPressCredentialsNotice />}

      <AnimatePresence initial={false}>
      {publishedPost && (
        <Appear key="published-success">
          <div className="mb-6 p-5 bg-green-50 text-green-900 rounded-2xl border border-green-200 dark:bg-green-950/40 dark:border-green-900/60 dark:text-green-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400 shrink-0" />
              <div>
                <p className="font-bold text-navy dark:text-white text-base">
                  {publishedPost.isPublished ? 'Post published successfully!' : 'Post saved as draft!'}
                </p>
                <p className="text-sm text-text-secondary dark:text-zinc-300">
                  {publishedPost.isPublished
                    ? 'Your post is now live on the website.'
                    : 'Your draft has been saved. You can continue editing or view it from the drafts list.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {publishedPost.url && publishedPost.isPublished && (
                <a
                  href={publishedPost.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-accent text-white hover:bg-accent/90 transition-colors shadow-sm"
                >
                  <span>View Post</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <Link
                href={resolvedBackHref}
                className="inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-navy dark:text-white hover:border-accent transition-colors"
              >
                {nepaliOnly ? 'Back to Nepali Posts' : 'Back to Posts'}
              </Link>
            </div>
          </div>
        </Appear>
      )}
      {error && (
        <Appear key="error">
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 dark:bg-red-950/40 dark:border-red-900/60 dark:text-red-300 font-medium">
          {error}
        </div>
        </Appear>
      )}
      </AnimatePresence>

      {lang === 'ne' && (
        <div className="w-full max-w-[1248px] mx-auto">
          <PostPublishingModeBar mode={publishMode} onChange={setPublishMode} lang={lang} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-10 lg:min-h-0 lg:grid lg:grid-cols-[minmax(0,860px)_340px] lg:justify-center lg:gap-12 lg:items-stretch lg:grid-rows-[minmax(0,1fr)]">

        {/* Left Column: Main Editor — same width as the public article column */}
        <div className="min-w-0 flex flex-col space-y-8 h-full lg:min-h-0">
          <div>
            <label htmlFor="title" className="block text-sm font-bold text-navy dark:text-white mb-2">Title</label>
            <input
              type="text"
              id="title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'ne' ? 'नेपाली शीर्षक लेख्नुहोस् (Add Nepali title)...' : 'Add title'}
              className="block w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 px-4 py-3 text-navy dark:text-white shadow-sm focus:border-accent focus:ring-1 focus:ring-accent transition-colors sm:text-lg font-bold"
            />
          </div>

          {lang === 'ne' && (effectiveMode === 'PDF' || effectiveMode === 'BOTH') && (
            <PostPdfUploadCard value={pdfUrl} onChange={setPdfUrl} lang={lang} />
          )}

          {(effectiveMode === 'WRITE' || effectiveMode === 'BOTH') && (
            <div className="flex-1 flex flex-col min-h-0 space-y-2">
              <label className="block text-sm font-bold text-navy dark:text-white mb-2">Content</label>
              <RichTextEditor value={content} onChange={setContent} scrollMode="document" />
            </div>
          )}
        </div>

        {/* Right Column: Settings */}
        <div className="w-full space-y-8 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <div className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-2xl border border-black/5 dark:border-white/5 space-y-6">
            <h3 className="font-bold text-navy dark:text-white border-b border-black/5 dark:border-white/10 pb-3">Publish</h3>

            <div className="flex items-center gap-3">
              <input
                id="isPublished"
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-5 w-5 rounded border-black/20 dark:border-white/20 text-accent focus:ring-accent bg-white dark:bg-zinc-900 transition-colors"
              />
              <label htmlFor="isPublished" className="block text-sm font-bold text-navy dark:text-white cursor-pointer select-none">
                Publish immediately
              </label>
            </div>

            <div>
              <label htmlFor="author" className="block text-sm font-bold text-navy dark:text-white mb-2">
                Author
              </label>
              <AuthorSelect
                authors={authorOptions}
                value={selectedAuthorId}
                onChange={setAuthorUserId}
                disabled={!authorMappingAvailable}
                placeholder={!authorMappingAvailable ? 'Author mapping unavailable (migration pending)' : undefined}
                emptyMessage={
                  !authorMappingAvailable
                    ? 'Author mapping is temporarily unavailable because database migrations are pending.'
                    : 'No eligible authors found. Create editors in Admin → Users.'
                }
                hint={
                  !authorMappingAvailable
                    ? 'Author mapping is temporarily unavailable because database migration 20261101000000 has not been applied yet. Posts will save under the default WordPress account.'
                    : selectedAuthor
                      ? isSelectedAuthorLinked
                        ? 'Posts are published under this author in WordPress. You remain the creator in the audit log.'
                        : 'This author has no WordPress author mapping, so the post will be published under the site\'s WordPress publishing account and credited to them in the audit log. Map them in Admin → Users to publish under their own byline.'
                      : currentUserIsLinked
                        ? 'Posts are published under this person. You remain the creator in the audit log.'
                        : 'Select an editor or administrator to credit as the author of this post.'
                }
              />
            </div>

            <MotionButton
              type="submit"
              disabled={loading || !canSave}
              className="w-full bg-accent hover:bg-accent-dark text-white px-6 py-3 rounded-xl font-bold transition-[background-color,border-color,color,box-shadow,opacity] transform shadow-lg shadow-accent/20 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? 'Saving...' : 'Save Post'}
            </MotionButton>

            <button
              type="button"
              onClick={handlePreview}
              className="w-full inline-flex items-center justify-center gap-2 border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-navy dark:text-white hover:border-gold hover:text-gold px-6 py-3 rounded-xl font-bold transition-all"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Preview
            </button>
            <p className="text-xs text-text-secondary">
              Opens the post on the live site view (new tab) without saving it.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-2xl border border-black/5 dark:border-white/5 space-y-4">
            <h3 className="font-bold text-navy dark:text-white border-b border-black/5 dark:border-white/10 pb-3">Format</h3>
            <div>
              <label htmlFor="type" className="block text-sm font-bold text-navy dark:text-white mb-2">Post Type</label>
              <select
                id="type"
                required
                value={type}
                onChange={(e) => changeType(e.target.value as PostType)}
                className="block w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 px-4 py-3 text-navy dark:text-white shadow-sm focus:border-accent focus:ring-1 focus:ring-accent transition-colors sm:text-sm font-medium"
              >
                {nepaliOnly ? (
                  NEPALI_POST_TYPES.filter(([val]) => val !== 'NEPALI_AIN_KANUN').map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))
                ) : defaultLang === 'ne' ? (
                  <>
                    <optgroup label="Nepali Posts (नेपाली)">
                      {NEPALI_POST_TYPES.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="English Posts">
                      {ENGLISH_POST_TYPES.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </optgroup>
                  </>
                ) : (
                  <>
                    <optgroup label="English Posts">
                      {ENGLISH_POST_TYPES.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Nepali Posts (नेपाली)">
                      {NEPALI_POST_TYPES.map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                    </optgroup>
                  </>
                )}
              </select>
            </div>

            <NepaliSubCategoryPicker postType={type} value={subCategory} onChange={setSubCategory} />

            {supportsPdfAndWritten && (
              <div className="rounded-xl border border-accent/20 bg-accent/5 p-3 text-xs text-navy dark:text-zinc-200 leading-relaxed">
                <strong>मुख्य फैसला / नजिरहरु:</strong> माथिको Publishing Mode बाट <strong>PDF अपलोड मात्र</strong>, <strong>लेख (Written) मात्र</strong>, वा <strong>दुवै (PDF + Write)</strong> छान्नुहोस्।
              </div>
            )}

            {lang === 'ne' && (
              <p className="text-xs text-text-muted">
                ऐन तथा कानून (PDF Only)?{' '}
                <Link href="/admin/nepali/acts/new" className="font-bold text-accent hover:underline">
                  नेपाली ऐन तथा कानूनमा PDF अपलोड गर्नुहोस् &rarr;
                </Link>
              </p>
            )}
          </div>

          <FeaturedImagePanel
            lang={lang}
            value={featuredImage}
            onChange={changeFeaturedImage}
            uploadBlockedReason={uploadBlockedReasons[lang]}
            notice={featuredNotice}
          />

        </div>
      </form>
    </div>
  );
}
