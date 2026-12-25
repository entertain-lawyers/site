'use client';

import { useEffect, useState } from 'react';
import {
  clearLoggedInHintCookie,
  hasLoggedInHint,
} from '@/lib/client-session-cookie';

export interface ClientSessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}

export interface ClientSession {
  user?: ClientSessionUser;
  expires?: string;
}

const SESSION_CACHE_KEY = 'el_nav_session_v1';
const SESSION_CACHE_TTL_MS = 120_000;

let inflightFetch: Promise<ClientSession | null> | null = null;

function readCachedSession(): { session: ClientSession | null; fresh: boolean } {
  if (typeof window === 'undefined') return { session: null, fresh: false };
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return { session: null, fresh: false };
    const parsed = JSON.parse(raw) as {
      session?: ClientSession | null;
      fetchedAt?: number;
    };
    if (!parsed || typeof parsed.fetchedAt !== 'number') {
      return { session: null, fresh: false };
    }
    const fresh = Date.now() - parsed.fetchedAt < SESSION_CACHE_TTL_MS;
    return { session: parsed.session ?? null, fresh };
  } catch {
    return { session: null, fresh: false };
  }
}

function writeCachedSession(session: ClientSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session?.user) {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
      return;
    }
    sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({ session, fetchedAt: Date.now() })
    );
  } catch {
    // Ignore private-mode storage quota errors.
  }
}

export function clearClientSessionStorage(): void {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
    } catch {
      // ignore
    }
  }
}

export function clearClientSessionCache(): void {
  clearClientSessionStorage();
  clearLoggedInHintCookie();
}

export async function fetchClientSessionIfHinted(): Promise<ClientSession | null> {
  if (!hasLoggedInHint()) {
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(SESSION_CACHE_KEY);
      } catch {
        // ignore
      }
    }
    return null;
  }

  const cached = readCachedSession();
  if (cached.fresh && cached.session?.user) {
    return cached.session;
  }

  if (!inflightFetch) {
    inflightFetch = fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as ClientSession | null;
        if (data?.user) {
          writeCachedSession(data);
          return data;
        }
        clearClientSessionCache();
        return null;
      })
      .catch(() => cached.session)
      .finally(() => {
        inflightFetch = null;
      });
  }

  return inflightFetch;
}

/**
 * Resolves the signed-in user for client shell chrome (Navbar, Comments)
 * without forcing SSR dynamic rendering or hitting /api/auth/session for
 * anonymous visitors.
 */
export function useClientSession(enabled = true): ClientSession | null {
  const [session, setSession] = useState<ClientSession | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    if (!hasLoggedInHint()) {
      clearClientSessionCache();
      queueMicrotask(() => {
        if (!cancelled) setSession(null);
      });
      return () => {
        cancelled = true;
      };
    }

    const cached = readCachedSession();
    if (cached.session?.user) {
      queueMicrotask(() => {
        if (!cancelled) setSession(cached.session);
      });
      if (cached.fresh) {
        return () => {
          cancelled = true;
        };
      }
    }

    fetchClientSessionIfHinted().then((resolved) => {
      if (!cancelled) {
        setSession(resolved);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return enabled ? session : null;
}
