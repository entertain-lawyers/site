/**
 * Pre-hydration theme and language-attribute initialization script.
 * Stored as a single shared constant so its SHA-256 CSP hash in
 * src/lib/csp-policy.ts always matches the exact inline <script> rendered by
 * src/app/layout.tsx without requiring a per-request nonce or headers().
 */
export const THEME_INIT_SCRIPT = `(function(){try{if(location.pathname.startsWith('/nepali')){document.documentElement.lang='ne';}var theme=localStorage.getItem('theme');if(theme==='dark'){document.documentElement.setAttribute('data-theme','dark');document.documentElement.classList.add('dark');}else{document.documentElement.setAttribute('data-theme','light');document.documentElement.classList.remove('dark');}}catch(e){}})();`;
