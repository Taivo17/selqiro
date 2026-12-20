export type AdvertisingDestination = Readonly<{
  href: string;
  domain: string;
  kind: "external" | "selqiro";
}>;

export const ADVERTISING_DESTINATION_MAX_LENGTH = 2048;
const selqiroHosts = new Set(["selqiro.com", "www.selqiro.com", "selqiro.vercel.app"]);
const localSuffixes = new Set(["localhost", "local", "internal", "lan", "home", "test", "invalid", "onion", "arpa"]);

/** Syntactic preview normalization only. This never fetches a destination,
 * resolves DNS, verifies ownership or authorizes a campaign. Display the ASCII
 * hostname supplied here rather than an advertiser-provided display label. */
export function normalizeAdvertisingDestination(raw: unknown): AdvertisingDestination | null {
  if (typeof raw !== "string" || raw.length > ADVERTISING_DESTINATION_MAX_LENGTH) return null;
  if (Array.from(raw).some(char => {const code = char.charCodeAt(0); return code < 32 || code >= 127 && code <= 159;})
    || /\p{Cf}/u.test(raw)) return null;
  const text = raw.trim();
  if (!/^https:\/\//i.test(text) || /[\s\\]/u.test(text) || text.slice(8).split(/[/?#]/, 1)[0].includes("@")) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    const labels = host.split(".");
    // IP literals (including URL's normalization of numeric/hexadecimal IPv4),
    // single-label names, local domains and malformed labels are not ad targets.
    if (host.length > 253 || labels.length < 2 || /^[0-9.]+$/.test(host)
      || labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
      || localSuffixes.has(labels.at(-1)!)
      || !/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(labels.at(-1)!)) return null;
    return Object.freeze({href: url.href, domain: host, kind: selqiroHosts.has(host) ? "selqiro" : "external"});
  } catch {
    return null;
  }
}
