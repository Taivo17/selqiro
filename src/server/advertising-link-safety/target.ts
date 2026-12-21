import "server-only";
import {normalizeAdvertisingDestination} from "../../entities/advertising-draft/model/destination";

// This is a conservative disclosure guard, not a way to prove a URL contains no
// secrets. Advertisements must use a publicly shareable destination. Do not
// remove a suspected credential and silently check a different URL.
const PRIVATE_KEYS = new Set(["access_token", "refresh_token", "id_token", "api_key", "apikey", "authorization",
  "auth_token", "token", "client_secret", "password", "passwd", "pwd", "session", "sessionid", "session_id",
  "signature", "sig", "x-amz-signature", "x-amz-security-token", "x-goog-signature", "security_token"]);
export function adLinkSafetyTarget(raw: unknown): string | null {
  if (typeof raw !== "string" || raw !== raw.trim()) return null;
  const destination = normalizeAdvertisingDestination(raw);
  if (!destination) return null;
  const url = new URL(destination.href);
  const sensitive = (params: URLSearchParams) => [...params.keys()].some(key => PRIVATE_KEYS.has(key.toLowerCase()));
  if (sensitive(url.searchParams)) return null;
  // OAuth fragments can also contain credentials even though a web server
  // would not normally receive them. A URL reputation API receives the URI.
  const fragment = url.hash.slice(1);
  if (sensitive(new URLSearchParams(fragment)) || fragment.includes("?") && sensitive(new URLSearchParams(fragment.slice(fragment.indexOf("?") + 1))))
    return null;
  // Keep the exact saved spelling: the durable cache/admission key hashes this
  // same string, and the provider sends it unchanged as the lookup URI.
  return raw;
}
