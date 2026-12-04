export type PublicMediaVariant = "thumbnail" | "card";

// Only the app's public managed-image routes support these fixed sizes. Owner
// routes, legacy image hosts and caller-supplied query strings keep their exact
// source. Choosing a smaller representation never changes publication access.
const MANAGED_PUBLIC_IMAGE = /^\/api\/v2\/(?:service|listing|horse)-media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9]$/i;

export function publicMediaVariant(
  source: string | null | undefined,
  variant: PublicMediaVariant,
): string | null | undefined {
  if (!source || (variant !== "thumbnail" && variant !== "card")) return source;
  if (!MANAGED_PUBLIC_IMAGE.test(source) || source.includes("\n") || source.includes("\r")) return source;
  return `${source}?variant=${variant}`;
}
