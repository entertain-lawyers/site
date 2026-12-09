import { NextRequest } from "next/server";
import { handlers } from "@/lib/auth";
import {
  LOGGED_IN_HINT_COOKIE,
  NEXTAUTH_COOKIE_NAMES,
} from "@/lib/client-session-cookie";

const HINT_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function isSecureCookieRequest(request: NextRequest): boolean {
  return (
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"
  );
}

function buildHintCookieValue(loggedIn: boolean, secure: boolean): string {
  const secureFlag = secure ? "; Secure" : "";
  if (loggedIn) {
    return `${LOGGED_IN_HINT_COOKIE}=1; Path=/; Max-Age=${HINT_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  }
  return `${LOGGED_IN_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`;
}

function detectSessionCookieAction(setCookies: string[]): "set" | "clear" | null {
  let action: "set" | "clear" | null = null;
  for (const header of setCookies) {
    for (const cookieName of NEXTAUTH_COOKIE_NAMES) {
      const prefix = `${cookieName}=`;
      const chunkPrefix = `${cookieName}.0=`;
      if (!header.startsWith(prefix) && !header.startsWith(chunkPrefix)) continue;

      const valuePart = header.slice(header.indexOf("=") + 1).split(";")[0]?.trim() ?? "";
      const isClearing =
        !valuePart ||
        /max-age=0\b/i.test(header) ||
        /expires=thu, 01 jan 1970/i.test(header);
      action = isClearing ? "clear" : "set";
    }
  }
  return action;
}

function appendHintCookie(
  response: Response,
  loggedIn: boolean,
  secure: boolean
): Response {
  const headers = new Headers(response.headers);
  headers.append("Set-Cookie", buildHintCookieValue(loggedIn, secure));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function GET(request: NextRequest) {
  const response = await handlers.GET(request);
  const secure = isSecureCookieRequest(request);
  const setCookies = response.headers.getSetCookie?.() ?? [];
  const cookieAction = detectSessionCookieAction(setCookies);

  if (cookieAction === "set") {
    return appendHintCookie(response, true, secure);
  }
  if (cookieAction === "clear") {
    return appendHintCookie(response, false, secure);
  }

  if (request.nextUrl.pathname.endsWith("/session") && response.ok) {
    const data = (await response.clone().json().catch(() => null)) as {
      user?: unknown;
    } | null;
    const hasHint = request.cookies.get(LOGGED_IN_HINT_COOKIE)?.value === "1";

    if (data?.user && !hasHint) {
      return appendHintCookie(response, true, secure);
    }
    if (!data?.user && hasHint) {
      return appendHintCookie(response, false, secure);
    }
  }

  return response;
}

export async function POST(request: NextRequest) {
  const response = await handlers.POST(request);
  const secure = isSecureCookieRequest(request);
  const setCookies = response.headers.getSetCookie?.() ?? [];
  const cookieAction = detectSessionCookieAction(setCookies);

  if (cookieAction === "set") {
    return appendHintCookie(response, true, secure);
  }
  if (cookieAction === "clear" || request.nextUrl.pathname.endsWith("/signout")) {
    return appendHintCookie(response, false, secure);
  }

  return response;
}
