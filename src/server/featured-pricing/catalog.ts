import "server-only";
import type {
  FeaturedCatalogConfiguration, FeaturedDuration, FeaturedMarket, FeaturedPriceVersion,
  FeaturedPriceSelection, FeaturedPriceResolution,
} from "./model";
import { boolean, country, fail, kind, list, positiveInteger, record, seconds, timestamp, token, unavailable, unique } from "./validation";

const code = "invalid_catalog";
const kinds = (input: unknown) => unique(list(input, value => kind(value, code), code), value => value, code);
const tokens = (input: unknown) => unique(list(input, value => token(value, code), code), value => value, code);

function parseDuration(input: unknown): FeaturedDuration {
  const value = record(input, ["id", "seconds", "enabled"], code);
  return Object.freeze({ id: token(value.id, code), seconds: seconds(value.seconds, code), enabled: boolean(value.enabled, code) });
}
function parseMarket(input: unknown): FeaturedMarket {
  const value = record(input, ["countryCode", "enabled", "offerKinds", "durationIds"], code);
  return Object.freeze({ countryCode: country(value.countryCode, code), enabled: boolean(value.enabled, code),
    offerKinds: kinds(value.offerKinds), durationIds: tokens(value.durationIds) });
}
function parseVersion(input: unknown): FeaturedPriceVersion {
  const value = record(input, ["versionId", "offerKind", "durationId", "effectiveFrom", "baseEnergyCost", "countryOverrides"], code);
  const countryOverrides = unique(list(value.countryOverrides, input => {
    const override = record(input, ["countryCode", "energyCost"], code);
    return Object.freeze({ countryCode: country(override.countryCode, code), energyCost: positiveInteger(override.energyCost, code) });
  }, code), value => value.countryCode, code);
  return Object.freeze({ versionId: token(value.versionId, code), offerKind: kind(value.offerKind, code),
    durationId: token(value.durationId, code), effectiveFrom: timestamp(value.effectiveFrom, code),
    baseEnergyCost: positiveInteger(value.baseEnergyCost, code), countryOverrides });
}

function parseConfiguration(input: unknown): FeaturedCatalogConfiguration {
  const value = record(input, ["schemaVersion", "product", "enabled", "offerKinds", "durations", "markets", "priceVersions"], code);
  if (value.schemaVersion !== 1 || value.product !== "featured") return fail(code);
  const offerKinds = kinds(value.offerKinds);
  const durations = unique(list(value.durations, parseDuration, code), value => value.id, code);
  const markets = unique(list(value.markets, parseMarket, code), value => value.countryCode, code);
  const versions = unique(list(value.priceVersions, parseVersion, code), value => value.versionId, code);
  const enabled = boolean(value.enabled, code);
  const durationIds = new Set(durations.map(value => value.id));
  const marketCodes = new Set(markets.map(value => value.countryCode));
  for (const market of markets) {
    if (market.offerKinds.some(value => !offerKinds.includes(value)) || market.durationIds.some(value => !durationIds.has(value))) return fail(code);
  }
  for (const version of versions) {
    if (!offerKinds.includes(version.offerKind) || !durationIds.has(version.durationId)
      || version.countryOverrides.some(value => !marketCodes.has(value.countryCode))) return fail(code);
  }
  unique(versions, value => value.offerKind + ":" + value.durationId + ":" + value.effectiveFrom, code);
  if (enabled && (!offerKinds.length || !durations.length || !markets.length || !versions.length)) return fail(code);
  return Object.freeze({ schemaVersion: 1, product: "featured", enabled, offerKinds, durations, markets,
    priceVersions: Object.freeze([...versions].sort((a, b) => Date.parse(b.effectiveFrom) - Date.parse(a.effectiveFrom))) });
}

function parseSelection(input: unknown): FeaturedPriceSelection {
  const code = "invalid_selection";
  const value = record(input, ["product", "offerKind", "countryCode", "durationId", "at"], code);
  if (value.product !== "featured") return fail(code);
  return Object.freeze({ product: "featured", offerKind: kind(value.offerKind, code), countryCode: country(value.countryCode, code),
    durationId: token(value.durationId, code), at: timestamp(value.at, "invalid_time") });
}

/** A validated, immutable in-memory catalog; neither construction nor lookup opens a sale. */
export class FeaturedPricingCatalog {
  readonly #configuration: FeaturedCatalogConfiguration;
  constructor(input: unknown) {
    this.#configuration = parseConfiguration(input);
    Object.freeze(this);
  }

  resolve(input: unknown): FeaturedPriceResolution {
    const selected = parseSelection(input), config = this.#configuration;
    if (!config.enabled) return unavailable("sales_closed");
    const market = config.markets.find(value => value.countryCode === selected.countryCode);
    if (!market?.enabled) return unavailable("market_unavailable");
    if (!config.offerKinds.includes(selected.offerKind) || !market.offerKinds.includes(selected.offerKind)) return unavailable("offer_kind_unavailable");
    const duration = config.durations.find(value => value.id === selected.durationId);
    if (!duration?.enabled || !market.durationIds.includes(duration.id)) return unavailable("duration_unavailable");
    const version = config.priceVersions.find(value => value.offerKind === selected.offerKind && value.durationId === duration.id
      && Date.parse(value.effectiveFrom) <= Date.parse(selected.at));
    if (!version) return unavailable("price_unavailable");
    const override = version.countryOverrides.find(value => value.countryCode === market.countryCode);
    return Object.freeze({ status: "resolved", terms: Object.freeze({ product: "featured", offerKind: selected.offerKind,
      countryCode: market.countryCode, durationId: duration.id, durationSeconds: duration.seconds,
      priceVersionId: version.versionId, priceEffectiveFrom: version.effectiveFrom,
      priceSource: override ? "country_override" : "base", energyCost: override ? override.energyCost : version.baseEnergyCost }) });
  }
}
