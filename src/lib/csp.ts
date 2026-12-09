import { headers } from "next/headers";

export { buildCsp, THEME_INIT_CSP_HASH } from "./csp-policy";

/**
 * Hand-authored inline scripts must carry the same nonce the proxy generated
 * for this request. Framework scripts pick it up automatically from the CSP
 * request header; author scripts read it here instead.
 */
export async function getScriptNonce(): Promise<string | undefined> {
  try {
    const headerList = await headers();
    return headerList.get("x-nonce") ?? undefined;
  } catch {
    // Outside a request scope (unit tests, static prerender passes): render
    // inline scripts without a nonce rather than crashing the page.
    return undefined;
  }
}
