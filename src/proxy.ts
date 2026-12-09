/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { studyMaterialLoginUrl } from "@/lib/callback-url";
import { buildCsp } from "@/lib/csp";
import { LOGGED_IN_HINT_COOKIE } from "@/lib/client-session-cookie";

const { auth } = NextAuth(authConfig);

/* ------------------------------------------------------------------------ */
/* Content-Security-Policy (Protected Routes)                               */
/*                                                                          */
/* Every HTML document request on protected routes (/admin, /dashboard,     */
/* /read, /profile) receives a freshly generated nonce. Next.js reads the   */
/* CSP from the forwarded request headers and adds the nonce to its own     */
/* framework scripts; the theme-init script is allowlisted by SHA-256 hash. */
/* ------------------------------------------------------------------------ */

type CspInjection = {
  nonce: string;
  requestHeaders: Headers;
  applyTo: (response: NextResponse) => NextResponse;
};

function isDocumentRequest(req: any): boolean {
  return req.method === "GET" || req.method === "HEAD";
}

function makeCspInjection(req: any): CspInjection {
  const nonce = crypto.randomUUID();
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  return {
    nonce,
    requestHeaders,
    applyTo(response: NextResponse) {
      response.headers.set("Content-Security-Policy", csp);
      return response;
    },
  };
}

function syncLoggedInHint(req: any, response: NextResponse, loggedIn: boolean): NextResponse {
  const isSecure = req.nextUrl?.protocol === "https:";
  if (loggedIn) {
    if (req.cookies?.get(LOGGED_IN_HINT_COOKIE)?.value !== "1") {
      response.cookies.set(LOGGED_IN_HINT_COOKIE, "1", {
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
        sameSite: "lax",
        secure: isSecure,
      });
    }
  } else if (req.cookies?.get(LOGGED_IN_HINT_COOKIE)) {
    response.cookies.set(LOGGED_IN_HINT_COOKIE, "", {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
      secure: isSecure,
    });
  }
  return response;
}

const authMiddleware = auth(async (req) => {
  const isLoggedIn = !!req.auth;
  const nextUrl = req.nextUrl;
  const isReader = nextUrl.pathname.startsWith("/read");
  const isAdminRoute = nextUrl.pathname.startsWith("/admin");

  if (!isLoggedIn) {
    let callbackUrl = nextUrl.pathname;
    if (nextUrl.search) {
      callbackUrl += nextUrl.search;
    }
    const target = isReader
      ? studyMaterialLoginUrl(callbackUrl)
      : `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;
    return syncLoggedInHint(req, NextResponse.redirect(new URL(target, nextUrl)), false);
  }

  // Middleware Role Gating (UX only - Server Actions enforce true security)
  if (isAdminRoute) {
    const authUser = req.auth as { user?: { role?: string } } | null;
    const role = authUser?.user?.role?.toUpperCase();
    if (role !== "ADMIN" && role !== "EDITOR") {
      return syncLoggedInHint(req, NextResponse.redirect(new URL("/dashboard", nextUrl)), true);
    }
  }

  // NextResponse.next() on its own does NOT forward modified request headers
  // to the renderer; forward req.headers so framework scripts get the CSP nonce.
  return syncLoggedInHint(req, NextResponse.next({ request: { headers: req.headers } }), true);
});

export default async function proxy(req: any, event: any) {
  const nextUrl = req.nextUrl;
  const isProtectedRoute =
    nextUrl.pathname.startsWith("/dashboard") ||
    nextUrl.pathname.startsWith("/admin") ||
    nextUrl.pathname.startsWith("/read") ||
    nextUrl.pathname.startsWith("/profile");

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const csp = isDocumentRequest(req) ? makeCspInjection(req) : null;
  if (!csp) return (authMiddleware as any)(req, event);

  // Hand the auth wrapper a request that already carries the CSP nonce
  // headers so its forwarded next() preserves them for the renderer.
  const authedReq = new NextRequest(req as NextRequest, {
    headers: csp.requestHeaders as any,
  });
  const response = await (authMiddleware as any)(authedReq, event);
  return csp.applyTo(response);
}

export const config = {
  // Scope Fluid Compute middleware strictly to authenticated routes so public
  // pages, bots, media, and sitemaps are served from CDN with zero CPU overhead.
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/read/:path*",
    "/profile/:path*",
  ],
};
