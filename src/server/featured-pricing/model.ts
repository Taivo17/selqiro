import "server-only";
import type { FeaturedOfferKind } from "../../entities/featured-management/model/protocol";

export type FeaturedPricingErrorCode = "invalid_catalog" | "invalid_selection" | "invalid_context" | "context_mismatch" | "invalid_policy" | "invalid_time";
export class FeaturedPricingError extends Error {
  constructor(readonly code: FeaturedPricingErrorCode) {
    super(code);
    this.name = "FeaturedPricingError";
  }
}

export type FeaturedDuration = Readonly<{ id: string; seconds: number; enabled: boolean }>;
export type FeaturedMarket = Readonly<{
  countryCode: string;
  enabled: boolean;
  offerKinds: readonly FeaturedOfferKind[];
  durationIds: readonly string[];
}>;
export type FeaturedPriceVersion = Readonly<{
  versionId: string;
  offerKind: FeaturedOfferKind;
  durationId: string;
  effectiveFrom: string;
  baseEnergyCost: number;
  countryOverrides: readonly Readonly<{ countryCode: string; energyCost: number }>[];
}>;
export type FeaturedCatalogConfiguration = Readonly<{
  schemaVersion: 1;
  product: "featured";
  enabled: boolean;
  offerKinds: readonly FeaturedOfferKind[];
  durations: readonly FeaturedDuration[];
  markets: readonly FeaturedMarket[];
  priceVersions: readonly FeaturedPriceVersion[];
}>;
export type FeaturedPriceSelection = Readonly<{
  product: "featured";
  offerKind: FeaturedOfferKind;
  countryCode: string;
  durationId: string;
  at: string;
}>;
export type FeaturedPriceTerms = Readonly<{
  product: "featured";
  offerKind: FeaturedOfferKind;
  countryCode: string;
  durationId: string;
  durationSeconds: number;
  priceVersionId: string;
  priceEffectiveFrom: string;
  priceSource: "base" | "country_override";
  energyCost: number;
}>;
export type FeaturedPricingUnavailable = Readonly<{
  status: "unavailable";
  reason: "sales_closed" | "market_unavailable" | "offer_kind_unavailable" | "duration_unavailable" | "price_unavailable" | "offer_unavailable";
}>;
export type FeaturedPriceResolution = FeaturedPricingUnavailable | Readonly<{ status: "resolved"; terms: FeaturedPriceTerms }>;

/** Values must come from an authenticated, authorized server read, never a request body. */
export type FeaturedPreviewContext = Readonly<{
  actorUserId: string;
  activeIdentityId: string;
  offer: Readonly<{
    kind: FeaturedOfferKind;
    offerId: string;
    identityId: string;
    countryCode: string;
    eligible: boolean;
  }>;
}>;
/** An unsigned preview DTO is not a payment, order, reservation, or entitlement. */
export type FeaturedQuotePreview = Readonly<{
  schemaVersion: 1;
  status: "preview";
  purpose: "non_purchasable_preview";
  purchasable: false;
  actorUserId: string;
  activeIdentityId: string;
  offer: Readonly<{ kind: FeaturedOfferKind; offerId: string; identityId: string; countryCode: string }>;
  terms: FeaturedPriceTerms;
  issuedAt: string;
  expiresAt: string;
}>;
export type FeaturedQuotePreviewResult = FeaturedPricingUnavailable | FeaturedQuotePreview;
