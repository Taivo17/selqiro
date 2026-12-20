import "server-only";
import { isFeaturedUuid, parseFeaturedStatusRequest } from "../../entities/featured-management/model/protocol";
import { FeaturedPricingCatalog } from "./catalog";
import type { FeaturedPreviewContext, FeaturedQuotePreviewResult } from "./model";
import { boolean, country, fail, record, seconds, timestamp, token, unavailable } from "./validation";

/** Shape and ownership consistency only. The caller must independently verify current server authority. */
function parseContext(input: unknown): FeaturedPreviewContext {
  const code = "invalid_context";
  const value = record(input, ["actorUserId", "activeIdentityId", "offer"], code);
  const offer = record(value.offer, ["kind", "offerId", "identityId", "countryCode", "eligible"], code);
  if (!isFeaturedUuid(value.actorUserId) || !isFeaturedUuid(value.activeIdentityId) || !isFeaturedUuid(offer.identityId)) return fail(code);
  let reference;
  try {
    reference = parseFeaturedStatusRequest({ expectedUserId: value.actorUserId, expectedIdentityId: value.activeIdentityId,
      offers: [{ kind: offer.kind, offerId: offer.offerId }] }).offers[0];
  } catch { return fail(code); }
  const context = Object.freeze({ actorUserId: value.actorUserId, activeIdentityId: value.activeIdentityId,
    offer: Object.freeze({ ...reference, identityId: offer.identityId, countryCode: country(offer.countryCode, code),
      eligible: boolean(offer.eligible, code) }) });
  if (context.activeIdentityId !== context.offer.identityId) return fail("context_mismatch");
  return context;
}

/**
 * Creates an unsigned, non-purchasable preview only. All arguments except the
 * exact product/duration selection must come from trusted server configuration
 * or a current authorized read. No authentication or database read occurs here.
 */
export function createFeaturedQuotePreview(
  catalog: FeaturedPricingCatalog,
  serverContext: unknown,
  selection: unknown,
  validityPolicy: unknown,
  serverTime: unknown,
): FeaturedQuotePreviewResult {
  if (!(catalog instanceof FeaturedPricingCatalog)) return fail("invalid_catalog");
  const context = parseContext(serverContext);
  const selected = record(selection, ["product", "durationId"], "invalid_selection");
  if (selected.product !== "featured") return fail("invalid_selection");
  const durationId = token(selected.durationId, "invalid_selection");
  const policy = record(validityPolicy, ["validForSeconds"], "invalid_policy");
  const validForSeconds = seconds(policy.validForSeconds, "invalid_policy");
  const issuedAt = timestamp(serverTime, "invalid_time");
  const expiresMilliseconds = Date.parse(issuedAt) + validForSeconds * 1000;
  // Keep exact millisecond arithmetic and the same finite four-digit UTC range.
  if (!Number.isSafeInteger(expiresMilliseconds) || expiresMilliseconds > Date.parse("9999-12-31T23:59:59.999Z")) return fail("invalid_policy");
  const expiresAt = new Date(expiresMilliseconds).toISOString();
  const resolved = catalog.resolve({ product: "featured", offerKind: context.offer.kind, countryCode: context.offer.countryCode,
    durationId, at: issuedAt });
  if (resolved.status === "unavailable") return resolved;
  if (!context.offer.eligible) return unavailable("offer_unavailable");
  return Object.freeze({ schemaVersion: 1, status: "preview", purpose: "non_purchasable_preview", purchasable: false,
    actorUserId: context.actorUserId, activeIdentityId: context.activeIdentityId,
    offer: Object.freeze({ kind: context.offer.kind, offerId: context.offer.offerId, identityId: context.offer.identityId,
      countryCode: context.offer.countryCode }), terms: resolved.terms, issuedAt, expiresAt });
}
