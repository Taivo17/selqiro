import {ADVERTISING_DESTINATION_MAX_LENGTH, normalizeAdvertisingDestination} from "./destination";

// This is a conservative disclosure guard, not a way to prove a URL contains no
// secrets. Advertisements must use a publicly shareable destination. Do not
// remove a suspected credential and silently check a different URL.
const PRIVATE_KEYS = new Set(["access_token", "refresh_token", "id_token", "api_key", "apikey", "authorization",
  "auth_token", "token", "client_secret", "password", "passwd", "pwd", "session", "sessionid", "session_id",
  "signature", "sig", "x-amz-signature", "x-amz-security-token", "x-goog-signature", "security_token"]);
function checkSubmittedUrl(raw: unknown): string | null {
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

// Validate the original spelling before URL can silently repair an invalid
// authority or strip controls. Never repair, trim or redact a submitted target.
function validReference(value: unknown, redirect: boolean): value is string {
  if (typeof value !== "string" || !value || value.length > ADVERTISING_DESTINATION_MAX_LENGTH
    || /[\s\\\p{Cc}\p{Cf}\p{Cs}<>"`]/u.test(value) || redirect && value.includes(",")) return false;
  const path = value.split(/[?#]/, 1)[0];
  if (/^https:\/\//i.test(path)) {
    const authority = path.slice(8).split("/", 1)[0];
    if (!/^[^%@:\u3002\uff0e\uff61]+(?::443)?$/u.test(authority)) return false;
  } else if (!redirect || path.startsWith("//") || path.split("/", 1)[0].includes(":")) return false;

  try {
    const decoded = decodeURIComponent(value);
    // Reject malformed UTF-8, nested escapes, escaped separators in the path
    // and encoded control characters. Keep ordinary UTF-8 and %20 in paths.
    if (/[\\\p{Cc}\p{Cf}\p{Cs}]|%[a-f0-9]{2}/iu.test(decoded) || /%(?:2f|23|3f|2e)/i.test(path)) return false;
    // Require a direct destination instead of a second URL hidden in a parameter.
    const normalized = decoded.normalize("NFKC");
    if (/(?:[=?&#;])[\s+]*(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(normalized)
      || /[=][\s+]*(?:javascript|data|vbscript|file|blob):/i.test(normalized)) return false;
    // The existing target guard checks ordinary query and fragment keys.
    // Also examine nested parameters and common aliases after decoding once.
    for (const field of normalized.split(/[?&#;/]/u)) {
      const equals = field.indexOf("=");
      if (equals < 0) continue;
      const key = field.slice(0, equals).toLowerCase().replace(/[^a-z0-9]/g, "");
      if (/(?:token|secret|signature|session|sessionid|authorization|apikey|password|passwd|pwd|credential|sig)$/.test(key)
        || ["key", "auth", "code", "jwt", "bearer"].includes(key)) return false;
    }
    return true;
  } catch {return false;}
}

/** Syntax and disclosure checks only. The exact spelling binds saved evidence. */
export function reviewDestinationTarget(value: unknown): string | null {
  return validReference(value, false) ? checkSubmittedUrl(value) : null;
}

/** Resolve one supplied Location, never issue a request. The caller must
 * separately enforce the origin, loop, count and version constraints. */
export function resolveAdLocation(previous: URL, location: unknown): URL | null {
  if (!validReference(location, true)) return null;
  try {
    const next = new URL(location, previous);
    // HTTP redirects inherit the previous fragment unless Location specifies one.
    if (!location.includes("#")) next.hash = previous.hash;
    return reviewDestinationTarget(next.href) ? next : null;
  } catch {return null;}
}
