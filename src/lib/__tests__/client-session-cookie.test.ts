import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  clearLoggedInHintCookie,
  hasLoggedInHint,
  hasNextAuthSessionCookieHeader,
  LOGGED_IN_HINT_COOKIE,
  setLoggedInHintCookie,
} from '../client-session-cookie';
import {
  clearClientSessionCache,
  clearClientSessionStorage,
} from '@/hooks/use-client-session';

describe('client-session-cookie', () => {
  beforeEach(() => {
    let cookieStore = '';
    vi.stubGlobal('window', { location: { protocol: 'http:' } });
    vi.stubGlobal('document', {
      get cookie() {
        return cookieStore;
      },
      set cookie(val: string) {
        const [pair] = val.split(';');
        const eqIdx = pair.indexOf('=');
        const name = pair.slice(0, eqIdx).trim();
        const value = pair.slice(eqIdx + 1).trim();
        const entries = cookieStore
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .filter((s) => !s.startsWith(`${name}=`));
        if (!/max-age=0\b/i.test(val) && value) {
          entries.push(`${name}=${value}`);
        }
        cookieStore = entries.join('; ');
      },
    });
    const store = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
  });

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

  it('preserves el_logged_in hint cookie on login storage clear and clears it on sign-out', () => {
    sessionStorage.setItem('el_nav_session_v1', JSON.stringify({ session: { user: { id: '1' } }, fetchedAt: Date.now() }));
    setLoggedInHintCookie();
    expect(hasLoggedInHint()).toBe(true);

    // Login path: clears stale sessionStorage WITHOUT wiping el_logged_in=1
    clearClientSessionStorage();
    expect(sessionStorage.getItem('el_nav_session_v1')).toBeNull();
    expect(hasLoggedInHint()).toBe(true);

    // Sign-out path: clears both sessionStorage and el_logged_in=1
    sessionStorage.setItem('el_nav_session_v1', 'cached');
    clearClientSessionCache();
    expect(sessionStorage.getItem('el_nav_session_v1')).toBeNull();
    expect(hasLoggedInHint()).toBe(false);

    clearLoggedInHintCookie();
    expect(hasLoggedInHint()).toBe(false);
  });
});
