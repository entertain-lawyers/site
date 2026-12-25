import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getWordPressBaseUrl,
  getWordPressSiteOrigin,
  normalizeWordPressPermalink,
  getWordPressAuthHeader,
  hasWordPressCredentials,
  getWordPressPosts,
  getWordPressPostBySlug,
  getWordPressPostById,
  getWordPressCategories,
  createWordPressCategory,
  ensureNepaliSubCategoryWpIds,
  createWordPressPost,
  updateWordPressPost,
  deleteWordPressPost,
  mapTypeToCategory,
  mapCategoryToType,
  WordPressAuthError,
  WordPressApiError,
  decodeHtmlEntities,
  parseWordPressPostId,
} from '../wordpress';

describe('WordPress REST API Client (src/lib/wordpress.ts)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe('Base URL Configuration & Language Separation', () => {
    it('should default to standard English WordPress REST API URL (cms)', () => {
      delete process.env.WP_ENGLISH_URL;
      expect(getWordPressBaseUrl('en')).toBe('https://cms.entertainlawyers.com/wp-json/wp/v2');
    });

    it('should default to standard Nepali WordPress REST API URL (cms)', () => {
      delete process.env.WP_NEPALI_URL;
      expect(getWordPressBaseUrl('ne')).toBe('https://cms.entertainlawyers.com/nepali/wp-json/wp/v2');
    });

    it('should respect custom English and Nepali environment variables', () => {
      process.env.WP_ENGLISH_URL = 'https://custom-en.example.com/wp-json/wp/v2/';
      process.env.WP_NEPALI_URL = 'https://custom-ne.example.com/wp-json/wp/v2/';

      expect(getWordPressBaseUrl('en')).toBe('https://custom-en.example.com/wp-json/wp/v2');
      expect(getWordPressBaseUrl('ne')).toBe('https://custom-ne.example.com/wp-json/wp/v2');
    });
  });

  describe('Site Origin Helper (getWordPressSiteOrigin)', () => {
    it('should return site root from standard English base URL (with env)', () => {
      process.env.WP_ENGLISH_URL = 'https://wp.example.com/wp-json/wp/v2';
      expect(getWordPressSiteOrigin('en')).toBe('https://wp.example.com');
    });

    it('should return site root from standard Nepali base URL (with env)', () => {
      process.env.WP_NEPALI_URL = 'https://wp.example.com/nepali/wp-json/wp/v2';
      expect(getWordPressSiteOrigin('ne')).toBe('https://wp.example.com/nepali');
    });

    it('should return site root from standard English base URL (default)', () => {
      delete process.env.WP_ENGLISH_URL;
      expect(getWordPressSiteOrigin('en')).toBe('https://cms.entertainlawyers.com');
    });

    it('should return site root from standard Nepali base URL (default)', () => {
      delete process.env.WP_NEPALI_URL;
      expect(getWordPressSiteOrigin('ne')).toBe('https://cms.entertainlawyers.com/nepali');
    });

    it('should handle base URL without /wp/json/', () => {
      process.env.WP_ENGLISH_URL = 'https://wp.example.com';
      expect(getWordPressSiteOrigin('en')).toBe('https://wp.example.com');
    });
  });

  describe('Permalink Normalization (normalizeWordPressPermalink)', () => {
    const testCases: Array<[string | null | undefined, 'en' | 'ne', string | null]> = [
      // (input, lang, expected)
      ['https://entertainlawyers.com/wp-content/uploads/2024/01/img.jpg', 'en', 'https://cms.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg'],
      ['https://www.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg', 'en', 'https://cms.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg'],
      ['https://cms.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg', 'en', 'https://cms.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg'],
      ['https://entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg', 'ne', 'https://cms.entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg'],
      ['https://www.entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg', 'ne', 'https://cms.entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg'],
      ['https://cms.entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg', 'ne', 'https://cms.entertainlawyers.com/nepali/wp-content/uploads/2024/01/img.jpg'],
      ['https://entertainlawyers.com/wp-content/uploads/2024/01/img.jpg?w=1024', 'en', 'https://cms.entertainlawyers.com/wp-content/uploads/2024/01/img.jpg?w=1024'],
      ['https://otherdomain.com/image.jpg', 'en', 'https://otherdomain.com/image.jpg'], // Non-entertainlawyers domains pass through
      ['/relative/path', 'en', null], // invalid/relative URL returns null
      ['', 'en', null],
      [null, 'en', null],
      [undefined, 'en', null],
    ];

    testCases.forEach(([input, lang, expected]) => {
      const label = `${input} (${lang})`;
      it(`should normalize ${label}`, () => {
        const result = normalizeWordPressPermalink(input, lang);
        expect(result).toBe(expected);
      });
    });
  });

  describe('Authentication Header & Credential Safety', () => {
    it('should throw WordPressAuthError when no credentials are set', () => {
      delete process.env.WP_AUTH_HEADER;
      delete process.env.WP_AUTH_USERNAME;
      delete process.env.WP_AUTH_APP_PASSWORD;

      expect(() => getWordPressAuthHeader()).toThrow(WordPressAuthError);
    });

    it('should construct Basic Auth header from username and app password', () => {
      delete process.env.WP_AUTH_HEADER;
      process.env.WP_AUTH_USERNAME = 'admin';
      process.env.WP_AUTH_APP_PASSWORD = 'abcd 1234 efgh 5678';

      const header = getWordPressAuthHeader();
      const expectedBase64 = Buffer.from('admin:abcd 1234 efgh 5678').toString('base64');
      expect(header).toBe(`Basic ${expectedBase64}`);
    });

    it('should prioritize explicit WP_AUTH_HEADER if provided', () => {
      process.env.WP_AUTH_HEADER = 'Bearer custom_token_123';
      process.env.WP_AUTH_USERNAME = 'admin';
      process.env.WP_AUTH_APP_PASSWORD = 'password';

      expect(getWordPressAuthHeader()).toBe('Bearer custom_token_123');
    });

    it('uses Nepali-specific credentials for the Nepali site and never falls back to the English pair', () => {
      process.env.WP_AUTH_HEADER = 'Basic shared';
      process.env.WP_NEPALI_AUTH_HEADER = 'Basic nepali';

      expect(getWordPressAuthHeader('en')).toBe('Basic shared');
      expect(getWordPressAuthHeader('ne')).toBe('Basic nepali');

      delete process.env.WP_NEPALI_AUTH_HEADER;
      expect(() => getWordPressAuthHeader('ne')).toThrow(WordPressAuthError);
      expect(hasWordPressCredentials('ne')).toBe(false);

      process.env.WP_NEPALI_AUTH_USERNAME = 'nepali-api';
      process.env.WP_NEPALI_AUTH_APP_PASSWORD = 'ne pass';
      expect(getWordPressAuthHeader('ne')).toBe(`Basic ${Buffer.from('nepali-api:ne pass').toString('base64')}`);
      expect(getWordPressAuthHeader('en')).toBe('Basic shared');
    });

    it('refuses a half-configured Nepali pair instead of signing in as the English user', () => {
      process.env.WP_AUTH_HEADER = 'Basic shared';
      process.env.WP_NEPALI_AUTH_USERNAME = 'nepali-api';
      delete process.env.WP_NEPALI_AUTH_APP_PASSWORD;
      delete process.env.WP_NEPALI_AUTH_HEADER;

      expect(() => getWordPressAuthHeader('ne')).toThrow(/WP_NEPALI_AUTH_APP_PASSWORD/);
      expect(getWordPressAuthHeader('en')).toBe('Basic shared');
      expect(hasWordPressCredentials('ne')).toBe(false);
      expect(hasWordPressCredentials('en')).toBe(true);
    });

    it('should fail write operations safely when auth credentials are missing', async () => {
      delete process.env.WP_AUTH_HEADER;
      delete process.env.WP_AUTH_USERNAME;
      delete process.env.WP_AUTH_APP_PASSWORD;

      await expect(createWordPressPost({ title: 'Test', content: 'Test' })).rejects.toThrow(WordPressAuthError);
      await expect(updateWordPressPost(123, { title: 'Test' })).rejects.toThrow(WordPressAuthError);
      await expect(deleteWordPressPost(123)).rejects.toThrow(WordPressAuthError);
    });
  });

  describe('Public Read Helpers & Pagination', () => {
    it('should fetch posts with correct URL, params, and pagination headers', async () => {
      const mockPosts = [
        { id: 1, title: { rendered: 'Post 1' }, slug: 'post-1', excerpt: { rendered: '' } },
        { id: 2, title: { rendered: 'Post 2' }, slug: 'post-2', excerpt: { rendered: '' } },
      ];

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => mockPosts,
        headers: new Headers({
          'X-WP-Total': '50',
          'X-WP-TotalPages': '5',
        }),
      } as Response);

      const result = await getWordPressPosts({ page: 2, perPage: 10, lang: 'en' });

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const calledUrl = fetchSpy.mock.calls[0][0] as string;
      expect(calledUrl).toContain('https://cms.entertainlawyers.com/wp-json/wp/v2/posts');
      expect(calledUrl).toContain('page=2');
      expect(calledUrl).toContain('per_page=10');

      expect(result.data).toEqual(mockPosts);
      expect(result.total).toBe(50);
      expect(result.totalPages).toBe(5);
      expect(result.page).toBe(2);
      expect(result.perPage).toBe(10);
    });

    it('should append _embed=true to URL if embed option is true', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => [],
        headers: new Headers(),
      } as Response);

      await getWordPressPosts({ embed: true, lang: 'en' });
      const calledUrl = fetchSpy.mock.calls[0][0] as string;
      expect(calledUrl).toContain('_embed=true');
    });

    it('should handle getWordPressPostBySlug', async () => {
      const mockPost = { id: 42, slug: 'test-post', title: { rendered: 'Test Post' }, excerpt: { rendered: 'Excerpt Test' } };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => [mockPost],
        headers: new Headers({ 'X-WP-Total': '1', 'X-WP-TotalPages': '1' }),
      } as Response);

      const post = await getWordPressPostBySlug('test-post', 'en');
      expect(post).toEqual(mockPost);
    });

    it('should return null for getWordPressPostById on 404', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: async () => ({ code: 'rest_post_invalid_id', message: 'Invalid post ID.' }),
      } as Response);

      const post = await getWordPressPostById(9999, 'en');
      expect(post).toBeNull();
    });

    it('should fetch categories correctly', async () => {
      const mockCategories = [{ id: 10, name: 'Constitutional Law', slug: 'constitutional-law' }];

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => mockCategories,
        headers: new Headers({ 'X-WP-Total': '1', 'X-WP-TotalPages': '1' }),
      } as Response);

      const res = await getWordPressCategories({ lang: 'ne' });
      expect(res.data).toEqual(mockCategories);
    });
  });

  describe('Error Handling & Request Timeout', () => {
    it('should return empty list on non-200 responses to survive outage', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => ({ message: 'Server crash' }),
      } as Response);

      const res = await getWordPressPosts();
      expect(res.data).toEqual([]);
      expect(res.total).toBe(0);
    });

    it('should surface the real error when throwOnError is set', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        json: async () => ({ message: 'Maintenance' }),
      } as Response);

      await expect(getWordPressPosts({ throwOnError: true })).rejects.toMatchObject({
        name: 'WordPressApiError',
        status: 503,
      });
    });

    it('should report an aborted request as a timeout when throwOnError is set', async () => {
      const abort = Object.assign(new Error('This operation was aborted'), { name: 'AbortError' });
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abort);

      await expect(getWordPressPosts({ throwOnError: true, timeoutMs: 5 })).rejects.toThrow(
        /timed out after 5ms/
      );
    });

    it('should return the provided base URL string as-is without validation', () => {
      process.env.WP_ENGLISH_URL = 'not-a-url';

      expect(getWordPressBaseUrl('en')).toBe('not-a-url');
    });
  });

  describe('Credential detection', () => {
    it('detects each supported credential shape', async () => {
      const { hasWordPressCredentials } = await import('../wordpress');

      delete process.env.WP_AUTH_HEADER;
      delete process.env.WP_AUTH_USERNAME;
      delete process.env.WP_AUTH_APP_PASSWORD;
      expect(hasWordPressCredentials()).toBe(false);

      process.env.WP_AUTH_HEADER = 'Bearer token';
      expect(hasWordPressCredentials()).toBe(true);

      delete process.env.WP_AUTH_HEADER;
      process.env.WP_AUTH_USERNAME = 'admin';
      expect(hasWordPressCredentials()).toBe(false);
      process.env.WP_AUTH_APP_PASSWORD = 'app password';
      expect(hasWordPressCredentials()).toBe(true);
    });
  });

  describe('Category Mapping', () => {

    it('should map English types to correct categories', () => {
      expect(mapTypeToCategory('NEWS', 'en')).toEqual([58]);
      expect(mapTypeToCategory('BLOG', 'en')).toEqual([61]);
      expect(mapTypeToCategory('OPINION', 'en')).toEqual([60]);
      expect(mapTypeToCategory('FACT', 'en')).toEqual([78]);
      expect(mapTypeToCategory('CASE_LAW', 'en')).toEqual([113]);
    });

    it('should map Nepali types to correct categories', () => {
      expect(mapTypeToCategory('NEPALI_SAMANYA_SAMACHAR', 'ne')).toEqual([58]);
      expect(mapTypeToCategory('NEPALI_ADALAT_SAMACHAR', 'ne')).toEqual([56]);
      expect(mapTypeToCategory('NEPALI_MUKHYA_SAMACHAR', 'ne')).toEqual([58]);
      expect(mapTypeToCategory('NEPALI_NAJIRHARU', 'ne')).toEqual([57]);
      expect(mapTypeToCategory('NEPALI_AIN_KANUN', 'ne')).toEqual([64]);
      expect(mapTypeToCategory('NEPALI_BLOG_BICHAR', 'ne')).toEqual([61]);
    });

    it('should explicitly throw on unknown English types', () => {
      expect(() => mapTypeToCategory('UNKNOWN_TYPE', 'en')).toThrowError('Unknown English post type: UNKNOWN_TYPE');
      expect(() => mapTypeToCategory('NEPALI_SAMANYA_SAMACHAR', 'en')).toThrowError('Unknown English post type: NEPALI_SAMANYA_SAMACHAR');
    });

    it('should explicitly throw on unknown Nepali types', () => {
      expect(() => mapTypeToCategory('UNKNOWN_TYPE', 'ne')).toThrowError('Unknown Nepali post type: UNKNOWN_TYPE');
      expect(() => mapTypeToCategory('NEWS', 'ne')).toThrowError('Unknown Nepali post type: NEWS');
    });

    it('should gracefully return UNKNOWN for unmapped or undefined categories', () => {
      // Undefined or empty array
      expect(mapCategoryToType(undefined, 'en')).toBe('UNKNOWN');
      expect(mapCategoryToType([], 'en')).toBe('UNKNOWN');

      // Unknown category ID
      expect(mapCategoryToType([99999], 'en')).toBe('UNKNOWN');
      expect(mapCategoryToType([99999], 'ne')).toBe('UNKNOWN');
    });

    it('should return correct type for known categories', () => {
      expect(mapCategoryToType([58], 'en')).toBe('NEWS');
      expect(mapCategoryToType([61], 'en')).toBe('BLOG');
      expect(mapCategoryToType([60], 'en')).toBe('OPINION');
      expect(mapCategoryToType([78], 'en')).toBe('FACT');
      expect(mapCategoryToType([81], 'en')).toBe('PERSONALITY');
      expect(mapCategoryToType([113], 'en')).toBe('CASE_LAW');
      expect(mapCategoryToType([58], 'ne')).toBe('NEPALI_SAMANYA_SAMACHAR');
      expect(mapCategoryToType([68], 'ne')).toBe('NEPALI_ADALAT_SAMACHAR');
      expect(mapCategoryToType([60], 'ne')).toBe('NEPALI_BLOG_BICHAR');
      expect(mapCategoryToType([64], 'ne')).toBe('NEPALI_AIN_KANUN');
      expect(mapCategoryToType([57], 'ne')).toBe('NEPALI_NAJIRHARU');
      expect(mapCategoryToType([79], 'ne')).toBe('NEPALI_NAJIRHARU');
    });

    it('should map all Case Law child and precedent categories to CASE_LAW', () => {
      // Specialized case law sub-disciplines
      const caseLawChildCategories = [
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
      ];

      for (const catId of caseLawChildCategories) {
        expect(mapCategoryToType([catId], 'en')).toBe('CASE_LAW');
      }

      // Precedents hierarchy
      expect(mapCategoryToType([79], 'en')).toBe('CASE_LAW');
      expect(mapCategoryToType([104], 'en')).toBe('CASE_LAW'); // Civil Precedent
      expect(mapCategoryToType([105], 'en')).toBe('CASE_LAW'); // Criminal Precedent
      expect(mapCategoryToType([106], 'en')).toBe('CASE_LAW'); // Writs Precedent
    });

    it('should map Notes, Question Papers, and auxiliary educational categories to BLOG', () => {
      // Notes root and child categories
      const notesCategories = [121, 118, 119, 120, 124, 152, 153, 154];
      for (const catId of notesCategories) {
        expect(mapCategoryToType([catId], 'en')).toBe('BLOG');
      }

      // Question Paper and Others
      expect(mapCategoryToType([126], 'en')).toBe('BLOG');
      expect(mapCategoryToType([1], 'en')).toBe('BLOG');
    });

    it('should map auxiliary News categories to NEWS', () => {
      expect(mapCategoryToType([66], 'en')).toBe('NEWS'); // International
      expect(mapCategoryToType([65], 'en')).toBe('NEWS'); // Current Affairs
      expect(mapCategoryToType([63], 'en')).toBe('NEWS'); // Highlight
    });

    it('should strictly respect category precedence when multiple categories are present', () => {
      // OPINION (60) takes top precedence
      expect(mapCategoryToType([60, 61], 'en')).toBe('OPINION');
      expect(mapCategoryToType([60, 113], 'en')).toBe('OPINION');
      expect(mapCategoryToType([60, 106, 1], 'en')).toBe('OPINION');

      // Primary BLOG (61) takes precedence over Case Law, Notes, and News
      expect(mapCategoryToType([61, 113], 'en')).toBe('BLOG');
      expect(mapCategoryToType([61, 122], 'en')).toBe('BLOG');
      expect(mapCategoryToType([61, 58], 'en')).toBe('BLOG');

      // FACT (78) & PERSONALITY (81) take precedence over Case Law and News
      expect(mapCategoryToType([78, 113], 'en')).toBe('FACT');
      expect(mapCategoryToType([81, 58], 'en')).toBe('PERSONALITY');

      // CASE_LAW takes precedence over secondary notes and news
      expect(mapCategoryToType([122, 58], 'en')).toBe('CASE_LAW');
      expect(mapCategoryToType([106, 1], 'en')).toBe('CASE_LAW');
      expect(mapCategoryToType([145, 126], 'en')).toBe('CASE_LAW');

      // Secondary BLOG notes take precedence over NEWS
      expect(mapCategoryToType([126, 58], 'en')).toBe('BLOG');
      expect(mapCategoryToType([1, 58], 'en')).toBe('BLOG');
    });
  });
});

describe('decodeHtmlEntities', () => {
  it('should decode HTML entities correctly', () => {
    expect(decodeHtmlEntities('&#8220;Test&#8221;')).toBe('“Test”');
    expect(decodeHtmlEntities('&#8230;')).toBe('…');
    expect(decodeHtmlEntities('&amp; &lt; &gt;')).toBe('& < >');
  });
});

describe('single-post reads and outages (regression)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  const errorResponse = (status: number) =>
    ({ ok: false, status, statusText: 'x', json: async () => ({}) }) as Response;

  it('throws instead of returning null when WordPress is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(errorResponse(503));
    await expect(getWordPressPostById(5769, 'en')).rejects.toBeInstanceOf(WordPressApiError);
  });

  it('throws on a network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(getWordPressPostById(5769, 'en')).rejects.toThrow('fetch failed');
  });

  it.each([401, 403, 404, 410])('treats HTTP %i as a missing post', async (status) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(errorResponse(status));
    await expect(getWordPressPostById(5769, 'en')).resolves.toBeNull();
  });

  it('sends credentials and bypasses the shared cache for authenticated reads', async () => {
    process.env.WP_AUTH_HEADER = 'Basic abc';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => [],
      headers: new Headers({ 'X-WP-Total': '0', 'X-WP-TotalPages': '0' }),
    } as Response);

    await getWordPressPosts({ status: 'draft', authenticated: true, throwOnError: true });

    const init = fetchSpy.mock.calls[0][1] as RequestInit & { next?: unknown };
    expect((init.headers as Record<string, string>).Authorization).toBe('Basic abc');
    expect(init.cache).toBe('no-store');
    expect(init.next).toBeUndefined();
  });

  it('never sends credentials on ordinary public reads', async () => {
    process.env.WP_AUTH_HEADER = 'Basic abc';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => [],
      headers: new Headers(),
    } as Response);

    await getWordPressPosts({ status: 'publish' });

    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    expect(init.cache).toBeUndefined();
  });
});

describe('parseWordPressPostId', () => {
  it('accepts canonical decimal ids only', () => {
    expect(parseWordPressPostId('5769')).toBe(5769);
    for (const bad of ['0', '05769', '0x1F', '1e3', ' 31', '31 ', '-5', '1.5', '', 'abc', '12345678901']) {
      expect(parseWordPressPostId(bad)).toBeNull();
    }
  });
});

describe('Nepali Sub-categories WordPress Integration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, WP_NEPALI_AUTH_HEADER: 'Basic ne-token' };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('maps Nepali category 63 to NEPALI_MUKHYA_SAMACHAR', () => {
    expect(mapCategoryToType([63], 'ne')).toBe('NEPALI_MUKHYA_SAMACHAR');
  });

  it('createWordPressCategory handles term_exists 400 idempotently', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      json: async () => ({ code: 'term_exists', data: { term_id: 215 } }),
    } as Response);

    const cat = await createWordPressCategory(
      { name: 'देवानी फैसला', slug: 'dewani-faisla', parent: 63 },
      'ne'
    );
    expect(cat.id).toBe(215);
  });

  it('ensureNepaliSubCategoryWpIds returns existing subcategory id when present', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 301, name: 'देवानी', slug: 'dewani-najir', parent: 57 }],
      headers: new Headers({ 'X-WP-Total': '1', 'X-WP-TotalPages': '1' }),
    } as Response);

    const ids = await ensureNepaliSubCategoryWpIds('dewani');
    expect(ids).toEqual([57, 301]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('ensureNepaliSubCategoryWpIds creates subcategory under parent when missing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
        headers: new Headers({ 'X-WP-Total': '0', 'X-WP-TotalPages': '0' }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 405, name: 'रिट फैसला', slug: 'writ-faisla', parent: 63 }),
      } as Response);

    const ids = await ensureNepaliSubCategoryWpIds('writ-faisla');
    expect(ids).toEqual([63, 405]);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const postInit = fetchSpy.mock.calls[1][1] as RequestInit;
    expect(JSON.parse(String(postInit.body))).toEqual({
      name: 'रिट फैसला',
      slug: 'writ-faisla',
      parent: 63,
    });
  });
});

