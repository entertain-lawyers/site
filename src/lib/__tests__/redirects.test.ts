import { describe, expect, it } from 'vitest';
import { findRedirectRule } from '../redirects';

describe('redirects helper', () => {
  const sampleRules = [
    { source: '/legacy-post', destination: '/news/2600', statusCode: 301 },
    { source: '/nepali/old-slug', destination: '/nepali/post/99', statusCode: 302 },
  ];

  it('matches normalized internal paths including trailing slashes and queries', async () => {
    await expect(findRedirectRule('/legacy-post/', sampleRules)).resolves.toEqual(sampleRules[0]);
    await expect(findRedirectRule('/legacy-post?utm=test', sampleRules)).resolves.toEqual(sampleRules[0]);
    await expect(findRedirectRule('/nepali/old-slug/', sampleRules)).resolves.toEqual(sampleRules[1]);
  });

  it('skips exempt prefixes even if a rule list contains them', async () => {
    const withExempt = [
      ...sampleRules,
      { source: '/admin/test', destination: '/', statusCode: 301 },
      { source: '/api/health', destination: '/', statusCode: 301 },
    ];
    await expect(findRedirectRule('/admin/test', withExempt)).resolves.toBeNull();
    await expect(findRedirectRule('/api/health', withExempt)).resolves.toBeNull();
  });

  it('returns null when no rule matches', async () => {
    await expect(findRedirectRule('/non-existent', sampleRules)).resolves.toBeNull();
  });
});
