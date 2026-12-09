import type { NextConfig } from "next";
import { buildCsp } from "./src/lib/csp-policy";

const nextConfig: NextConfig = {
  deploymentId:
    process.env.NEXT_DEPLOYMENT_ID ||
    process.env.VERCEL_DEPLOYMENT_ID ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_SHA ||
    undefined,
  poweredByHeader: false,
  compress: true,
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 's3.us-east-005.backblazeb2.com' },
      { protocol: 'https', hostname: 'entertainlawyers.com' },
      { protocol: 'https', hostname: 'www.entertainlawyers.com' },
      { protocol: 'https', hostname: 'secure.gravatar.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: '*.googleusercontent.com' },
      // CMS media proxied via rewrites (Phase 1: CMS hostname compatibility)
      { protocol: 'https', hostname: 'cms.entertainlawyers.com', pathname: '/wp-content/uploads/**' },
      { protocol: 'https', hostname: 'cms.entertainlawyers.com', pathname: '/nepali/wp-content/uploads/**' },
    ],
    minimumCacheTTL: 86400,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '25mb',
    },
    optimizePackageImports: ['lucide-react', 'motion', '@measured/puck'],
  },
  async rewrites() {
    return [
      // Phase 1: Proxy legacy WordPress media paths to CMS host.
      // Destination is fixed; no user-controlled host. Query strings are forwarded.
      { source: '/wp-content/:path*', destination: 'https://cms.entertainlawyers.com/wp-content/:path*' },
      { source: '/nepali/wp-content/:path*', destination: 'https://cms.entertainlawyers.com/nepali/wp-content/:path*' },
    ];
  },
  async headers() {
    const securityHeaders = [
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains',
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=()',
      },
    ];

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // Public and static/ISR routes get a static CSP at the CDN edge so
        // RootLayout never has to read headers() or run proxy.ts per request.
        // Protected dynamic routes (/admin, /dashboard, /read, /profile) are
        // excluded here so proxy.ts can emit a strict per-request nonce policy
        // without creating a second conjunction header.
        source: '/((?!admin(?:/|$)|dashboard(?:/|$)|read(?:/|$)|profile(?:/|$)).*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: buildCsp(),
          },
        ],
      },
      {
        // The act reader modal embeds this PDF proxy in an iframe on the same
        // origin; DENY blocks even same-origin framing ("This content is
        // blocked" in the reader).
        source: '/api/acts/:id/pdf',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
    ];
  },
};

export default nextConfig;
