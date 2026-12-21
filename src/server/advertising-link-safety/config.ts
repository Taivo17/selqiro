import "server-only";

export type AdLinkSafetyConfig = Readonly<{apiKey: string; timeoutMs: number}>;

/** Enabling this sends the submitted public destination URL to Google Web Risk.
 * This key is server-only and must be restricted to the Web Risk API. */
export function adLinkSafetyConfig(environment: Record<string, string | undefined> = process.env): AdLinkSafetyConfig | null {
  const apiKey = environment.GOOGLE_WEB_RISK_API_KEY;
  if (environment.SELQIRO_AD_LINK_CHECK_ENABLED !== "1" || !apiKey || !/^[A-Za-z0-9_-]{16,256}$/.test(apiKey)) return null;
  return Object.freeze({apiKey, timeoutMs: 5000});
}
