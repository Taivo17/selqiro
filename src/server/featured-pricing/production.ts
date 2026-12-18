import "server-only";
import { FeaturedPricingCatalog } from "./catalog";

// No price, paid duration, currency, validity policy or provider is selected.
// Environment variables and browser input cannot open this source-only stage.
const closedCatalog = new FeaturedPricingCatalog({ schemaVersion: 1, product: "featured", enabled: false,
  offerKinds: [], durations: [], markets: [], priceVersions: [] });

export function getProductionFeaturedPricingCatalog(): FeaturedPricingCatalog {
  return closedCatalog;
}
