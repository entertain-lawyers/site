import { describe, expect, it } from 'vitest';
import { hasNextAuthSessionCookieHeader, LOGGED_IN_HINT_COOKIE } from '../client-session-cookie';

describe('client-session-cookie', () => {
  it('uses expected hint cookie name', () => {
    expect(LOGGED_IN_HINT_COOKIE).toBe('el_logged_in');
  });

  it('detects standard, secure, and chunked Auth.js session cookies', () => {
    expect(hasNextAuthSessionCookieHeader(null)).toBe(false);
    expect(hasNextAuthSessionCookieHeader('')).toBe(false);
    expect(hasNextAuthSessionCookieHeader('theme=dark; el_logged_in=1')).toBe(false);

    expect(hasNextAuthSessionCookieHeader('authjs.session-token=abc123')).toBe(true);
    expect(hasNextAuthSessionCookieHeader('foo=1; __Secure-authjs.session-token=xyz')).toBe(true);
    expect(hasNextAuthSessionCookieHeader('authjs.session-token.0=chunk0')).toBe(true);
    expect(hasNextAuthSessionCookieHeader('__Secure-authjs.session-token.0=chunk0')).toBe(true);
  });
});
