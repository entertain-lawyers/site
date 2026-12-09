import { createHash } from 'crypto';
import { describe, expect, it } from 'vitest';
import { buildCsp, THEME_INIT_CSP_HASH } from '../csp-policy';
import { THEME_INIT_SCRIPT } from '../theme-script';

describe('csp-policy', () => {
  it('computes THEME_INIT_CSP_HASH matching THEME_INIT_SCRIPT SHA-256 digest', () => {
    const digest = createHash('sha256').update(THEME_INIT_SCRIPT).digest('base64');
    expect(THEME_INIT_CSP_HASH).toBe(digest);
  });

  it('builds a static CDN-cacheable CSP when no nonce is supplied', () => {
    const policy = buildCsp();
    expect(policy).toMatch(/script-src [^;]*'self'[^;]*'unsafe-inline'/);
    expect(policy).not.toContain("'nonce-");
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it('builds a strict nonce + script-hash CSP when a nonce is supplied', () => {
    const policy = buildCsp('unit-test-nonce');
    expect(policy).toContain("'nonce-unit-test-nonce'");
    expect(policy).toContain(`'sha256-${THEME_INIT_CSP_HASH}'`);
    expect(policy).not.toMatch(/script-src [^;]*'unsafe-inline'/);
  });
});
