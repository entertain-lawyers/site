export const LOGGED_IN_HINT_COOKIE = 'el_logged_in';
export const NEXTAUTH_COOKIE_NAMES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
] as const;

const HINT_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function hintCookieSecureAttr(): string {
  return typeof window !== 'undefined' && window.location.protocol === 'https:'
    ? '; Secure'
    : '';
}

export function hasLoggedInHint(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie
    .split(';')
    .some((part) => part.trim() === `${LOGGED_IN_HINT_COOKIE}=1`);
}

export function setLoggedInHintCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${LOGGED_IN_HINT_COOKIE}=1; Path=/; Max-Age=${HINT_MAX_AGE_SECONDS}; SameSite=Lax${hintCookieSecureAttr()}`;
}

export function clearLoggedInHintCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${LOGGED_IN_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${hintCookieSecureAttr()}`;
}

export function hasNextAuthSessionCookieHeader(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return NEXTAUTH_COOKIE_NAMES.some(
    (name) =>
      cookieHeader.includes(`${name}=`) ||
      cookieHeader.includes(`${name}.0=`)
  );
}
