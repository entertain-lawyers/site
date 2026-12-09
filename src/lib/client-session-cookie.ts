export const LOGGED_IN_HINT_COOKIE = 'el_logged_in';
export const NEXTAUTH_COOKIE_NAMES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
] as const;

export function hasLoggedInHint(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie
    .split(';')
    .some((part) => part.trim() === `${LOGGED_IN_HINT_COOKIE}=1`);
}

export function clearLoggedInHintCookie(): void {
  if (typeof document === 'undefined') return;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';
  document.cookie = `${LOGGED_IN_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function hasNextAuthSessionCookieHeader(cookieHeader: string | null): boolean {
  if (!cookieHeader) return false;
  return NEXTAUTH_COOKIE_NAMES.some(
    (name) =>
      cookieHeader.includes(`${name}=`) ||
      cookieHeader.includes(`${name}.0=`)
  );
}
