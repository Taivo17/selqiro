/** A retired entry point may carry one validated identifier to its V2 page.
 * Query parameters and former write commands are deliberately not transferred.
 * The destination still performs its own authentication and authorization. */
export function retiredV1DetailHref(kind: "listing" | "message" | "profile", value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (kind === "profile") {
    // Built Next routes may supply the still-encoded segment. Decode once,
    // then reject any remaining encoding or separator before making a URL.
    if (!value || value.length > 1800) return null;
    try {
      const slug = decodeURIComponent(value);
      if (!slug || slug.length > 200 || slug === "." || slug === ".." ||
          /[\\/\u0000-\u0020\u007f%?#]/.test(slug)) return null;
      return "/v2/profile/" + encodeURIComponent(slug);
    }
    catch { return null; }
  }
  if (!/^[1-9][0-9]{0,18}$/.test(value) || BigInt(value) > BigInt("9223372036854775807")) return null;
  return (kind === "listing" ? "/v2/listing/" : "/v2/messages/") + value;
}
