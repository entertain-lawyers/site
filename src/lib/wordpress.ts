/* eslint-disable @typescript-eslint/no-explicit-any */
import { revalidateTag } from 'next/cache';
import {
  findWpCategoryForSubKey,
  getSubCategoryDef,
  type NepaliSubCategoryKey,
} from './nepali-subcategories';

/**
 * Custom Error for WordPress API Errors
 */
export class WordPressApiError extends Error {
  public readonly status?: number;
  public readonly endpoint?: string;
  public readonly data?: unknown;

  constructor(message: string, status?: number, endpoint?: string, data?: unknown) {
    super(message);
    this.name = 'WordPressApiError';
    this.status = status;
    this.endpoint = endpoint;
    this.data = data;
  }
}

/**
 * Custom Error for Missing or Invalid Credentials
 */
export class WordPressAuthError extends Error {
  constructor(message: string = 'WordPress authentication credentials are missing or unconfigured.') {
    super(message);
    this.name = 'WordPressAuthError';
  }
}

export type WordPressLanguage = 'en' | 'ne';

export interface WordPressRenderedField {
  rendered: string;
}

export interface WordPressPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  status: 'publish' | 'draft' | 'future' | 'private' | 'trash' | string;
  type: string;
  link: string;
  title: WordPressRenderedField;
  content: WordPressRenderedField;
  excerpt: WordPressRenderedField;
  author: number;
  featured_media: number;
  categories: number[];
  tags: number[];
  meta?: Record<string, unknown>;
  _embedded?: {
    'wp:featuredmedia'?: Array<{
      source_url: string;
      [key: string]: unknown;
    }>;
    [key: string]: unknown;
  };
}

export interface WordPressCategory {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
  taxonomy: string;
  parent: number;
}

export interface WordPressMedia {
  id: number;
  date: string;
  slug: string;
  link: string;
  title: WordPressRenderedField;
  author: number;
  source_url: string;
  mime_type: string;
  media_details?: {
    width?: number;
    height?: number;
    file?: string;
    sizes?: Record<string, { source_url: string; width: number; height: number }>;
  };
}

export interface WordPressPaginatedResponse<T> {
  data: T[];
  total: number;
  totalPages: number;
  page: number;
  perPage: number;
}

export interface WordPressQueryOptions {
  page?: number;
  perPage?: number;
  search?: string;
  categories?: number[];
  slug?: string;
  status?: string;
  lang?: WordPressLanguage;
  order?: 'asc' | 'desc';
  orderBy?: string;
  timeoutMs?: number;
  revalidate?: number | false;
  tags?: string[];
  embed?: boolean;
  /** Comma-separated WP `_fields` allow-list (keeps search-index fetches small). */
  fields?: string;
  /**
   * Reject instead of returning an empty page. Public pages keep the empty
   * fallback so an outage degrades gracefully; admin screens opt in so they can
   * tell "no posts" apart from "WordPress is unavailable".
   */
  throwOnError?: boolean;
  /**
   * Send the server's WordPress credentials (admin screens only). Required for
   * `draft`/`trash` statuses and for opening an unpublished post. These
   * responses are never written to the shared fetch cache.
   */
  authenticated?: boolean;
  /** Extra endpoint-specific query parameters (e.g. `media_type` on /media). */
  params?: Record<string, string>;
}

export interface WordPressCreatePostInput {
  title: string;
  content: string;
  status?: 'publish' | 'draft' | 'private';
  categories?: number[];
  tags?: number[];
  featured_media?: number;
  /** WordPress user id to publish as (not a local user id). */
  author?: number;
  slug?: string;
}

export interface WordPressUpdatePostInput {
  title?: string;
  content?: string;
  status?: 'publish' | 'draft' | 'private' | 'trash';
  categories?: number[];
  tags?: number[];
  featured_media?: number;
  /** WordPress user id to publish as (not a local user id). */
  author?: number;
  slug?: string;
}

export interface WordPressAuthor {
  id: number;
  name: string;
  slug: string;
}

/**
 * Returns the public-facing origin of the WordPress site (site root URL).
 * Derived from the configured REST API base URL.
 */
export function getWordPressSiteOrigin(lang: WordPressLanguage = 'en'): string {
  const baseUrl = getWordPressBaseUrl(lang);
  // Remove the REST API path segment to get the site root.
  // Works for both standard and custom REST API paths as long as they contain /wp-json/.
  const rootUrl = baseUrl.split('/wp-json/')[0].replace(/\/+$/, '');
  if (rootUrl) return rootUrl;
  return lang === 'ne' ? 'https://cms.entertainlawyers.com/nepali' : 'https://cms.entertainlawyers.com';
}

/**
 * Normalizes a WordPress permalink to use the configured CMS site origin.
 * Replaces apex (entertainlawyers.com) or www (www.entertainlawyers.com) hosts
 * with the configured CMS origin host for the given language.
 */
export function normalizeWordPressPermalink(
  link: string | undefined | null,
  lang: WordPressLanguage = 'en'
): string | null {
  if (!link?.trim()) return null;
  try {
    const targetOrigin = getWordPressSiteOrigin(lang);
    const targetUrl = new URL(targetOrigin);
    const inputUrl = new URL(link);

    // Replace host if it's an entertainlawyers domain, or if it matches target origin host
    if (
      inputUrl.hostname === 'entertainlawyers.com' ||
      inputUrl.hostname === 'www.entertainlawyers.com' ||
      inputUrl.hostname === 'cms.entertainlawyers.com'
    ) {
      inputUrl.protocol = targetUrl.protocol;
      inputUrl.hostname = targetUrl.hostname;
      inputUrl.port = targetUrl.port;
    }
    return inputUrl.toString();
  } catch {
    return null;
  }
}

/**
 * Returns base URL for English or Nepali WordPress REST API
 */
export function getWordPressBaseUrl(lang: WordPressLanguage = 'en'): string {
  if (lang === 'ne') {
    return (process.env.WP_NEPALI_URL || 'https://cms.entertainlawyers.com/nepali/wp-json/wp/v2').replace(/\/+$/, '');
  }
  return (process.env.WP_ENGLISH_URL || 'https://cms.entertainlawyers.com/wp-json/wp/v2').replace(/\/+$/, '');
}

const SHARED_AUTH_ENV = {
  header: 'WP_AUTH_HEADER',
  username: 'WP_AUTH_USERNAME',
  password: 'WP_AUTH_APP_PASSWORD',
} as const;

const NEPALI_AUTH_ENV = {
  header: 'WP_NEPALI_AUTH_HEADER',
  username: 'WP_NEPALI_AUTH_USERNAME',
  password: 'WP_NEPALI_AUTH_APP_PASSWORD',
} as const;

type AuthEnv = {
  header: string;
  username: string;
  password: string;
};

/**
 * The English and Nepali WordPress installs have distinct identity and
 * authentication systems. Nepali strictly uses its own credentials
 * (WP_NEPALI_AUTH_*) and never falls back to English credentials.
 */
function authEnvFor(lang: WordPressLanguage): AuthEnv {
  return lang === 'ne' ? NEPALI_AUTH_ENV : SHARED_AUTH_ENV;
}

function buildWordPressAuthHeader(env: AuthEnv): string | null {
  const header = process.env[env.header]?.trim();
  if (header) return header;

  const username = process.env[env.username];
  const password = process.env[env.password];
  if (!username || !password) return null;

  return `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
}

export function hasWordPressCredentials(lang: WordPressLanguage = 'en'): boolean {
  return Boolean(buildWordPressAuthHeader(authEnvFor(lang)));
}

/**
 * Retrieves authentication header for WordPress write operations.
 * Fails safely if credentials are not configured on the server.
 */
export function getWordPressAuthHeader(lang: WordPressLanguage = 'en'): string {
  if (typeof window !== 'undefined') {
    throw new WordPressAuthError('WordPress authentication operations must strictly run on the server.');
  }

  const env = authEnvFor(lang);
  const header = buildWordPressAuthHeader(env);
  if (header) return header;

  throw new WordPressAuthError(
    `${lang === 'ne' ? 'Nepali WordPress' : 'WordPress'} authentication credentials are missing. Set ${env.header} (or ${env.username} and ${env.password}).`
  );
}

/**
 * Core internal fetcher for public WordPress REST API read requests.
 */
async function fetchWordPress<T>(
  endpoint: string,
  options: WordPressQueryOptions = {}
): Promise<WordPressPaginatedResponse<T>> {
  const lang = options.lang || 'en';
  const baseUrl = getWordPressBaseUrl(lang);
  const timeoutMs = options.timeoutMs ?? 8000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const tags = options.tags || ['wordpress', `wordpress-${lang}`, `wordpress-${endpoint.split('/')[1] || 'general'}`];
  const revalidate = options.revalidate !== undefined ? options.revalidate : 3600;

  try {
    // A malformed WP_ENGLISH_URL/WP_NEPALI_URL must fail here (and be reported to
    // the admin screen) instead of throwing before the error handler below.
    const url = new URL(`${baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`);

    if (options.page) url.searchParams.set('page', String(options.page));
    if (options.perPage) url.searchParams.set('per_page', String(options.perPage));
    if (options.search) url.searchParams.set('search', options.search);
    if (options.categories && options.categories.length > 0) {
      url.searchParams.set('categories', options.categories.join(','));
    }
    if (options.slug) url.searchParams.set('slug', options.slug);
    if (options.status) url.searchParams.set('status', options.status);
    if (options.order) {
      url.searchParams.set('order', options.order);
    } else if (endpoint.startsWith('/posts')) {
      url.searchParams.set('order', 'desc');
    }
    if (options.orderBy) {
      url.searchParams.set('orderby', options.orderBy);
    } else if (endpoint.startsWith('/posts')) {
      url.searchParams.set('orderby', 'date');
    }
    if (options.embed) url.searchParams.set('_embed', 'true');
    if (options.fields) url.searchParams.set('_fields', options.fields);
    for (const [key, value] of Object.entries(options.params ?? {})) url.searchParams.set(key, value);

    const fetchOptions: RequestInit & { next?: { tags?: string[]; revalidate?: number | false } } = {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        ...(options.authenticated ? { Authorization: getWordPressAuthHeader(lang) } : {}),
      },
      signal: controller.signal,
    };

    if (options.authenticated) {
      // Drafts and trash must never land in the cache public pages read from.
      fetchOptions.cache = 'no-store';
    } else if (revalidate !== undefined || tags.length > 0) {
      fetchOptions.next = {
        tags,
        ...(revalidate !== undefined ? { revalidate } : {}),
      };
    }

    const response = await fetch(url.toString(), fetchOptions);

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw new WordPressApiError(
        `WordPress API error ${response.status}: ${response.statusText}`,
        response.status,
        endpoint,
        errorData
      );
    }

    const data: T[] = await response.json();
    const total = parseInt(response.headers.get('X-WP-Total') || String(Array.isArray(data) ? data.length : 0), 10);
    const totalPages = parseInt(response.headers.get('X-WP-TotalPages') || '1', 10);

    return {
      data: Array.isArray(data) ? data : ([data] as unknown as T[]),
      total,
      totalPages,
      page: options.page || 1,
      perPage: options.perPage || (Array.isArray(data) ? data.length : 1),
    };
  } catch (error: any) {
    // Public content must survive a WordPress outage. Return an empty page so
    // list/detail pages render their empty state instead of a 500. Admin
    // callers pass throwOnError so they can show the real outage instead.
    const reason =
      error?.name === 'AbortError'
        ? `timed out after ${timeoutMs}ms`
        : error instanceof Error
          ? error.message
          : String(error);
    console.error(`[wordpress] ${endpoint} failed: ${reason}`);
    if (options.throwOnError) {
      // Keep our own error types intact: wrapping WordPressAuthError would hide
      // a missing credential behind a generic API failure, so admin screens
      // could not tell the operator which env vars to set.
      if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
        throw error;
      }
      throw new WordPressApiError(reason, undefined, endpoint);
    }
    return {
      data: [],
      total: 0,
      totalPages: 0,
      page: options.page || 1,
      perPage: options.perPage || 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Decodes HTML entities commonly found in WordPress titles and excerpts.
 */
export function decodeHtmlEntities(str: string | undefined | null): string {
  if (!str) return '';
  return str.replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(dec))
            .replace(/&#x([0-9a-f]+);/gi, (match, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&apos;/g, "'")
            .replace(/&nbsp;/g, ' ');
}

/**
 * Safely invalidates Next.js cache tags
 */
function invalidateCacheTags(lang: WordPressLanguage) {
  try {
    // `{ expire: 0 }`: the next visitor gets fresh content, not a stale copy
    // (the deprecated one-argument form behaved the same way).
    revalidateTag('wordpress', { expire: 0 });
    revalidateTag(`wordpress-${lang}`, { expire: 0 });
  } catch {
    // Graceful fallback when outside Next.js request context (e.g., unit testing)
  }
}

/**
 * GET posts with pagination & filtering
 */
export async function getWordPressPosts(
  options: WordPressQueryOptions = {}
): Promise<WordPressPaginatedResponse<WordPressPost>> {
  const result = await fetchWordPress<WordPressPost>('/posts', options);
  if (result.data) {
    result.data = result.data.map((post) => ({
      ...post,
      title: { ...post.title, rendered: decodeHtmlEntities(post.title?.rendered) },
      excerpt: { ...post.excerpt, rendered: decodeHtmlEntities(post.excerpt?.rendered) },
    }));
  }
  return result;
}

import { cache } from 'react';

/**
 * GET single post by slug
 */
export const getWordPressPostBySlug = cache(async (
  slug: string,
  lang: WordPressLanguage = 'en'
): Promise<WordPressPost | null> => {
  const result = await fetchWordPress<WordPressPost>('/posts', { slug, lang, perPage: 1 });
  const post = result.data[0];
  if (!post) return null;
  return {
    ...post,
    title: { ...post.title, rendered: decodeHtmlEntities(post.title?.rendered) },
    excerpt: { ...post.excerpt, rendered: decodeHtmlEntities(post.excerpt?.rendered) },
  };
});

/** WordPress answers these for ids that do not exist or are not public. */
const MISSING_POST_STATUSES = new Set([401, 403, 404, 410]);

/**
 * GET single post by ID.
 *
 * Returns `null` only when WordPress says the post does not exist (or is not
 * visible to this request). Any other failure — timeout, 5xx, bad config —
 * throws. Callers previously got `null` for outages too, so article pages
 * answered a WordPress outage with a 404, which replaced the cached page and
 * told crawlers the article was gone.
 *
 * Wrapped in React `cache` so metadata generation and page rendering share the
 * exact same request rather than calling WordPress twice sequentially.
 */
export const getWordPressPostById = cache(async (
  id: number,
  lang: WordPressLanguage = 'en',
  { authenticated = false }: { authenticated?: boolean } = {}
): Promise<WordPressPost | null> => {
  try {
    const result = await fetchWordPress<WordPressPost>(`/posts/${id}`, {
      lang,
      embed: true,
      throwOnError: true,
      authenticated,
    });
    const post = result.data[0];
    if (!post) return null;
    return {
      ...post,
      title: { ...post.title, rendered: decodeHtmlEntities(post.title?.rendered) },
      excerpt: { ...post.excerpt, rendered: decodeHtmlEntities(post.excerpt?.rendered) },
      content: { ...post.content, rendered: post.content?.rendered?.split('<div class="wpra-reactions-wrap')[0] || '' }
    };
  } catch (error: any) {
    if (error instanceof WordPressApiError && error.status && MISSING_POST_STATUSES.has(error.status)) {
      return null;
    }
    throw error;
  }
});

/**
 * Users WordPress exposes as post authors (`who=authors`). The `roles` and
 * `email` fields are not available to a non-admin API user, so this list is
 * only used to attach a name to an explicitly mapped author id.
 */
export async function listWordPressAuthors(lang: WordPressLanguage = 'en'): Promise<WordPressAuthor[]> {
  const result = await fetchWordPress<WordPressAuthor>('/users', {
    lang,
    perPage: 100,
    fields: 'id,name,slug',
    params: { who: 'authors' },
    throwOnError: true,
    authenticated: hasWordPressCredentials(lang),
    revalidate: 0,
    timeoutMs: 10000,
  });
  return result.data;
}

/** One WordPress author, or null when WordPress hides or cannot find it. */
export async function getWordPressAuthor(
  id: number,
  lang: WordPressLanguage = 'en'
): Promise<WordPressAuthor | null> {
  try {
    const result = await fetchWordPress<WordPressAuthor>(`/users/${id}`, {
      lang,
      fields: 'id,name,slug',
      throwOnError: true,
      authenticated: hasWordPressCredentials(lang),
      revalidate: 0,
      timeoutMs: 10000,
    });
    return result.data[0] ?? null;
  } catch {
    return null;
  }
}

export interface WordPressAuthenticatedUser {
  id: number;
  name: string;
  slug?: string;
}

/**
 * The WordPress account this server authenticates as on one install (the owner
 * of the application password). It is the account WordPress credits implicitly
 * when a post is created, so it is also the correct explicit author for a local
 * author with no mapping.
 *
 * Resolved from `/users/me`, never derived from a local id or a name. Each
 * install keeps its own credentials: Nepali never uses the English account.
 */
export async function getWordPressAuthenticatedUser(
  lang: WordPressLanguage = 'en'
): Promise<WordPressAuthenticatedUser> {
  const result = await fetchWordPress<WordPressAuthenticatedUser>('/users/me', {
    lang,
    fields: 'id,name,slug',
    throwOnError: true,
    authenticated: true,
    revalidate: 0,
    timeoutMs: 10000,
  });

  const user = result.data[0];
  if (!user || !Number.isInteger(user.id) || user.id <= 0) {
    throw new WordPressApiError(
      'WordPress did not return a valid id for the authenticated account.',
      502,
      '/users/me'
    );
  }
  return user;
}

/**
 * Parses a WordPress post id from a route segment. Only canonical decimal ids
 * are accepted: `Number()` also took "0x1F", "1e3" and " 31 ", which served
 * the same article under many URLs.
 */
export function parseWordPressPostId(segment: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(segment)) return null;
  return Number(segment);
}

/**
 * GET categories with pagination & filtering
 */
export async function getWordPressCategories(
  options: WordPressQueryOptions = {}
): Promise<WordPressPaginatedResponse<WordPressCategory>> {
  return fetchWordPress<WordPressCategory>('/categories', options);
}

/**
 * GET category by slug
 */
export async function getWordPressCategoryBySlug(
  slug: string,
  lang: WordPressLanguage = 'en'
): Promise<WordPressCategory | null> {
  const result = await fetchWordPress<WordPressCategory>('/categories', { slug, lang, perPage: 1 });
  return result.data[0] || null;
}

/**
 * Creates a WordPress category via authenticated REST API.
 * Handles WordPress `term_exists` (400) idempotently by returning the existing term id.
 */
export async function createWordPressCategory(
  input: { name: string; slug: string; parent?: number },
  lang: WordPressLanguage = 'en'
): Promise<WordPressCategory> {
  const authHeader = getWordPressAuthHeader(lang);
  const baseUrl = getWordPressBaseUrl(lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${baseUrl}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }

      const wpErr = errorData as { code?: string; data?: { term_id?: number } } | null;
      if (response.status === 400 && wpErr?.code === 'term_exists' && typeof wpErr.data?.term_id === 'number') {
        invalidateCacheTags(lang);
        return {
          id: wpErr.data.term_id,
          count: 0,
          description: '',
          link: '',
          name: input.name,
          slug: input.slug,
          taxonomy: 'category',
          parent: input.parent ?? 0,
        };
      }

      throw new WordPressApiError(
        `Failed to create WordPress category: ${response.statusText}`,
        response.status,
        '/categories',
        errorData
      );
    }

    const created: WordPressCategory = await response.json();
    invalidateCacheTags(lang);
    return created;
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      throw new WordPressApiError('Create category request to WordPress timed out', 408, '/categories');
    }
    if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
      throw error;
    }
    throw new WordPressApiError(`Failed to create category: ${error?.message || String(error)}`, 500, '/categories');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ensures the Nepali WordPress subcategory exists (creating it under its parent
 * if missing) and returns `[parentWpCategoryId, subWpCategoryId]`.
 */
export async function ensureNepaliSubCategoryWpIds(subKey: NepaliSubCategoryKey): Promise<number[]> {
  const def = getSubCategoryDef(subKey);
  if (!def) {
    throw new Error(`Unknown Nepali sub-category: ${subKey}`);
  }

  const existingRes = await getWordPressCategories({
    lang: 'ne',
    perPage: 100,
    fields: 'id,name,slug,parent',
    revalidate: 0,
    authenticated: hasWordPressCredentials('ne'),
    throwOnError: true,
  });

  const existing = findWpCategoryForSubKey(subKey, existingRes.data);
  if (existing?.id) {
    return [def.parentWpCategoryId, existing.id];
  }

  const created = await createWordPressCategory(
    {
      name: def.wpName,
      slug: def.wpSlug,
      parent: def.parentWpCategoryId,
    },
    'ne'
  );

  return [def.parentWpCategoryId, created.id];
}

/**
 * GET media item by ID
 */
export async function getWordPressMediaById(
  id: number,
  lang: WordPressLanguage = 'en',
  { authenticated = false }: { authenticated?: boolean } = {}
): Promise<WordPressMedia | null> {
  try {
    const result = await fetchWordPress<WordPressMedia>(`/media/${id}`, { lang, throwOnError: true, authenticated });
    return result.data[0] || null;
  } catch (error: any) {
    if (error instanceof WordPressApiError && error.status && MISSING_POST_STATUSES.has(error.status)) {
      return null;
    }
    throw error;
  }
}

/**
 * Why WordPress writes are not allowed on this deployment, or null when they
 * are. Preview deployments and WP_READ_ONLY protect production WordPress.
 */
export function getWordPressWriteBlock(lang: WordPressLanguage = 'en'): string | null {
  if (process.env.VERCEL_ENV === 'preview' || process.env.WP_READ_ONLY === 'true') {
    return 'WordPress writes are disabled on this Preview deployment to protect production WordPress.';
  }
  if (!hasWordPressCredentials(lang)) {
    return lang === 'ne'
      ? 'This server has no Nepali WordPress credentials. Set WP_NEPALI_AUTH_USERNAME and WP_NEPALI_AUTH_APP_PASSWORD (or WP_NEPALI_AUTH_HEADER) and redeploy. The English WP_AUTH_* credentials are not used for Nepali.'
      : 'This server has no WordPress credentials. Set WP_AUTH_USERNAME and WP_AUTH_APP_PASSWORD and redeploy.';
  }
  return null;
}

/**
 * Images in the Media Library, newest first. Uses the server's credentials when
 * configured (so images attached to drafts are listed) and is never cached, so
 * a fresh upload shows up immediately.
 */
export async function listWordPressMedia({
  lang = 'en',
  page = 1,
  perPage = 24,
  search,
}: {
  lang?: WordPressLanguage;
  page?: number;
  perPage?: number;
  search?: string;
}): Promise<WordPressPaginatedResponse<WordPressMedia>> {
  return fetchWordPress<WordPressMedia>('/media', {
    lang,
    page,
    perPage,
    search: search?.trim() || undefined,
    order: 'desc',
    orderBy: 'date',
    params: { media_type: 'image' },
    fields: 'id,date,slug,link,title,author,source_url,mime_type,media_details',
    throwOnError: true,
    authenticated: hasWordPressCredentials(lang),
    revalidate: 0,
    timeoutMs: 10000,
  });
}

/**
 * Authenticated upload of one image to the Media Library of `lang`. The caller
 * validates the bytes first; this only transports them.
 */
export async function uploadWordPressMedia(
  file: { bytes: Uint8Array; filename: string; mimeType: string; title?: string },
  lang: WordPressLanguage = 'en',
  timeoutMs = 30000
): Promise<WordPressMedia> {
  const authHeader = getWordPressAuthHeader(lang);
  const baseUrl = getWordPressBaseUrl(lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/media`, {
      method: 'POST',
      headers: {
        'Content-Type': file.mimeType,
        'Content-Disposition': `attachment; filename="${file.filename.replace(/["\\\r\n]/g, '')}"`,
        'Authorization': authHeader,
        'Accept': 'application/json',
      },
      body: file.bytes as BodyInit,
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw new WordPressApiError(
        `Failed to upload media to WordPress: ${response.status} ${response.statusText}`,
        response.status,
        '/media',
        errorData
      );
    }

    let media: WordPressMedia = await response.json();

    // Use the editor's title instead of the slugified filename WordPress derives.
    if (file.title?.trim()) {
      try {
        const titled = await fetch(`${baseUrl}/media/${media.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader, Accept: 'application/json' },
          body: JSON.stringify({ title: file.title.trim(), alt_text: file.title.trim() }),
          signal: controller.signal,
          cache: 'no-store',
        });
        if (titled.ok) media = await titled.json();
      } catch {
        // The image is uploaded; a missing title is not worth failing over.
      }
    }

    return media;
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new WordPressApiError(`Upload to WordPress timed out after ${Math.round(timeoutMs / 1000)}s`, 408, '/media');
    }
    if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
      throw error;
    }
    throw new WordPressApiError(`Failed to upload media: ${error instanceof Error ? error.message : String(error)}`, 502, '/media');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authenticated POST request to create a post in WordPress
 */
export async function createWordPressPost(
  input: WordPressCreatePostInput,
  lang: WordPressLanguage = 'en'
): Promise<WordPressPost> {
  const authHeader = getWordPressAuthHeader(lang);
  const baseUrl = getWordPressBaseUrl(lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${baseUrl}/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw new WordPressApiError(
        `Failed to create WordPress post: ${response.statusText}`,
        response.status,
        '/posts',
        errorData
      );
    }

    const post: WordPressPost = await response.json();
    invalidateCacheTags(lang);
    return post;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new WordPressApiError('Create post request to WordPress timed out', 408, '/posts');
    }
    if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
      throw error;
    }
    throw new WordPressApiError(`Failed to create post: ${error.message}`, 500, '/posts');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authenticated POST request to update an existing post in WordPress
 */
export async function updateWordPressPost(
  id: number,
  input: WordPressUpdatePostInput,
  lang: WordPressLanguage = 'en'
): Promise<WordPressPost> {
  const authHeader = getWordPressAuthHeader(lang);
  const baseUrl = getWordPressBaseUrl(lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${baseUrl}/posts/${id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw new WordPressApiError(
        `Failed to update WordPress post ${id}: ${response.statusText}`,
        response.status,
        `/posts/${id}`,
        errorData
      );
    }

    const post: WordPressPost = await response.json();
    invalidateCacheTags(lang);
    return post;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new WordPressApiError(`Update post ${id} request timed out`, 408, `/posts/${id}`);
    }
    if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
      throw error;
    }
    throw new WordPressApiError(`Failed to update post: ${error.message}`, 500, `/posts/${id}`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authenticated DELETE request to delete a post in WordPress
 */
export async function deleteWordPressPost(
  id: number,
  force: boolean = false,
  lang: WordPressLanguage = 'en'
): Promise<{ deleted: boolean; previous?: Partial<WordPressPost> }> {
  const authHeader = getWordPressAuthHeader(lang);
  const baseUrl = getWordPressBaseUrl(lang);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const url = new URL(`${baseUrl}/posts/${id}`);
    if (force) url.searchParams.set('force', 'true');

    const response = await fetch(url.toString(), {
      method: 'DELETE',
      headers: {
        'Authorization': authHeader,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = null;
      }
      throw new WordPressApiError(
        `Failed to delete WordPress post ${id}: ${response.statusText}`,
        response.status,
        `/posts/${id}`,
        errorData
      );
    }

    const result = await response.json();
    invalidateCacheTags(lang);
    return {
      deleted: result.deleted ?? true,
      previous: result.previous,
    };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new WordPressApiError(`Delete post ${id} request timed out`, 408, `/posts/${id}`);
    }
    if (error instanceof WordPressApiError || error instanceof WordPressAuthError) {
      throw error;
    }
    throw new WordPressApiError(`Failed to delete post: ${error.message}`, 500, `/posts/${id}`);
  } finally {
    clearTimeout(timer);
  }
}

const EN_WP_CATEGORIES = {
  NEWS: 58,
  BLOG: 61,
  OPINION: 60,
  FACT: 78,
  PERSONALITY: 81,
  CASE_LAW: 113,
};

/**
 * Complete list of English WordPress category IDs representing Case Laws & Judicial Precedents:
 * - 113: Case Law (root parent)
 * - 114–117, 122, 123, 125, 127–129, 135, 137–139, 142–151: Specialized Case Law sub-disciplines
 * - 79: Precedent (root parent)
 * - 104 (Civil Precedent), 105 (Criminal Precedent), 106 (Writs Precedent)
 */
export const EN_CASE_LAW_CATEGORY_IDS = [
  113, // Case Law (root)
  114, // Criminal Law-II
  115, // Criminal Law-I
  116, // Procedural Law-I
  117, // Procedural Law-II
  122, // Family Law
  123, // Contract Law-I
  125, // Property Law (case-law)
  127, // Environmental Law
  128, // Juvenile Delinquency
  129, // Criminology and Penology
  135, // Contract Law-II
  137, // Intellectual Property Law
  138, // Evidence Law
  139, // Law of Banking and Negotiable Instruments
  142, // Labour Law
  143, // Election Law
  144, // Taxation Law
  145, // Company Law and Governance
  146, // Socio Economic Crime
  147, // Interpretation of Law
  148, // Social Work and Social Welfare Law
  149, // Corporate Law and Management
  150, // Fiscal Law
  151, // Gender and Inclusive Justice
  79,  // Precedent (root)
  104, // Civil Precedent
  105, // Criminal Precedent
  106, // Writs Precedent
] as const;

/**
 * Category IDs classified under English Blogs, Notes, Question Papers and General Articles:
 * - 61: Blog (root)
 * - 121: Notes (root), 118, 119, 120, 124, 152, 153, 154 (Notes children)
 * - 126: Question Paper
 * - 1: Others
 */
export const EN_BLOG_CATEGORY_IDS = [
  61,  // Blog (root)
  121, // Notes (root)
  118, // Criminal Law Notes-I
  119, // Criminal Law Notes-II
  120, // Public International Law-II
  124, // Property Law Notes
  152, // 9th Semester Criminal Moot Court
  153, // 8th Semester Civil Moot Court Complete File
  154, // 8th Semester Clinical Law-II (Conveyancing)
  126, // Question Paper
  1,   // Others
] as const;

/**
 * Category IDs classified under English News:
 * - 58: News (root)
 * - 66: International
 * - 65: Current Affairs
 * - 63: Highlight
 */
export const EN_NEWS_CATEGORY_IDS = [
  58, // News (root)
  66, // International
  65, // Current Affairs
  63, // Highlight
] as const;

const NE_WP_CATEGORIES = {
  NEPALI_SAMANYA_SAMACHAR: 58,
  NEPALI_ADALAT_SAMACHAR: 56,
  NEPALI_MUKHYA_SAMACHAR: 58,
  NEPALI_NAJIRHARU: 57,
  NEPALI_AIN_KANUN: 64,
  NEPALI_BLOG_BICHAR: 61,
};

export function mapTypeToCategory(type: string, lang: 'en' | 'ne'): number[] {
  if (lang === 'ne') {
    const catId = (NE_WP_CATEGORIES as any)[type];
    if (!catId) throw new Error(`Unknown Nepali post type: ${type}`);
    return [catId];
  }
  const catId = (EN_WP_CATEGORIES as any)[type];
  if (!catId) throw new Error(`Unknown English post type: ${type}`);
  return [catId];
}

export function mapCategoryToType(categories: number[] | undefined, lang: 'en' | 'ne'): string {
  if (!categories || !Array.isArray(categories)) {
    return 'UNKNOWN';
  }
  if (lang === 'ne') {
    // Court news: अदालत (56), उच्च अदालत (68), सर्वोच्च अदालत (55), जिल्ला अदालत (69)
    if (categories.includes(56) || categories.includes(68) || categories.includes(55) || categories.includes(69)) return 'NEPALI_ADALAT_SAMACHAR';
    // Precedents: नजिर (57), मुद्दा (79)
    if (categories.includes(57) || categories.includes(79)) return 'NEPALI_NAJIRHARU';
    // Acts/Laws: ऐन/कानुन (64)
    if (categories.includes(64)) return 'NEPALI_AIN_KANUN';
    // Blog & Opinion: ब्लग (61), विचार (60)
    if (categories.includes(61) || categories.includes(60)) return 'NEPALI_BLOG_BICHAR';
    // Major Decisions (मुख्य फैसला): हाइलाइट (63)
    if (categories.includes(63)) return 'NEPALI_MUKHYA_SAMACHAR';
    // General News: राष्ट्रिय (58), समसामयिक (65), अन्तर्राष्ट्रिय (66), अन्य (1)
    if (categories.includes(58) || categories.includes(65) || categories.includes(66) || categories.includes(1)) return 'NEPALI_SAMANYA_SAMACHAR';
    return 'UNKNOWN';
  }

  // English taxonomy precedence:
  // 1. Opinion pieces take precedence (e.g. tagged as both Blog and Opinion)
  if (categories.includes(60)) return 'OPINION';
  // 2. Primary Blog (61)
  if (categories.includes(61)) return 'BLOG';
  // 3. Historical Facts & Personalities
  if (categories.includes(78)) return 'FACT';
  if (categories.includes(81)) return 'PERSONALITY';
  // 4. Case Laws and Judicial Precedents (including child categories)
  if (categories.some((c) => (EN_CASE_LAW_CATEGORY_IDS as readonly number[]).includes(c))) return 'CASE_LAW';
  // 5. Notes, Moot Courts, Question Papers, and General Articles
  if (categories.some((c) => (EN_BLOG_CATEGORY_IDS as readonly number[]).includes(c))) return 'BLOG';
  // 6. News, International, Current Affairs, Highlights
  if (categories.some((c) => (EN_NEWS_CATEGORY_IDS as readonly number[]).includes(c))) return 'NEWS';

  return 'UNKNOWN';
}
