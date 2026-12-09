import { createHash } from "node:crypto";
import { storageOriginForCsp } from "./storage-origin";
import { THEME_INIT_SCRIPT } from "./theme-script";

const isDev = process.env.NODE_ENV !== "production";

/**
 * SHA-256 hash of THEME_INIT_SCRIPT so protected routes enforced by strict
 * nonce CSP in src/proxy.ts still allow the static root-layout theme script
 * without forcing RootLayout to call headers().
 */
export const THEME_INIT_CSP_HASH = createHash("sha256")
  .update(THEME_INIT_SCRIPT)
  .digest("base64");

/**
 * Single source of truth for the Content-Security-Policy.
 *
 * - Without a nonce (public static/ISR routes via next.config.ts): emits a
 *   cache-friendly policy with 'unsafe-inline' in script-src so pages can be
 *   statically prerendered and cached at the CDN edge.
 * - With a nonce (protected/authenticated routes via src/proxy.ts): replaces
 *   'unsafe-inline' in script-src with the per-request nonce plus the SHA-256
 *   hash of the static theme-init script.
 */
export function buildCsp(nonce?: string): string {
  const b2Origin = storageOriginForCsp(process.env.B2_ENDPOINT, isDev);
  const b2OriginPart = b2Origin ? ` ${b2Origin}` : "";
  const scriptSrc = [
    "'self'",
    "https://va.vercel-scripts.com",
    ...(isDev ? ["'unsafe-eval'"] : []),
    ...(nonce
      ? [`'nonce-${nonce}'`, `'sha256-${THEME_INIT_CSP_HASH}'`]
      : ["'unsafe-inline'"]),
  ].join(" ");

  const imgSrc = [
    "'self'",
    "blob:",
    "data:",
    "https://entertainlawyers.com",
    "https://www.entertainlawyers.com",
    "https://secure.gravatar.com",
    "https://cms.entertainlawyers.com",
    "https://lh3.googleusercontent.com",
    "https://*.googleusercontent.com",
    b2OriginPart,
  ]
    .filter(Boolean)
    .join(" ");

  const directives = [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src ${imgSrc}`,
    `font-src 'self'`,
    `connect-src 'self'${b2OriginPart} https://va.vercel-scripts.com https://vitals.vercel-insights.com`,
    `worker-src 'self' blob:`,
    // 'self' lets the act reader modal embed our same-origin PDF proxy.
    `frame-src 'self' https://www.google.com https://maps.google.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' https://epay.esewa.com.np https://rc-epay.esewa.com.np`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : [`upgrade-insecure-requests`]),
  ];

  return directives.join("; ") + ";";
}
