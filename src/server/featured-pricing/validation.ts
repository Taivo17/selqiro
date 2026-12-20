import "server-only";
import { isLocationCountry } from "../../entities/location/model/countries";
import type { FeaturedOfferKind } from "../../entities/featured-management/model/protocol";
import { FeaturedPricingError, type FeaturedPricingErrorCode } from "./model";

export function fail(code: FeaturedPricingErrorCode): never { throw new FeaturedPricingError(code); }

/** Only explicit data fields are accepted: no aliases, extra keys or getters. */
export function record(input: unknown, keys: readonly string[], code: FeaturedPricingErrorCode): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail(code);
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) return fail(code);
  const ownKeys = Reflect.ownKeys(input);
  if (ownKeys.length !== keys.length || ownKeys.some(key => typeof key !== "string" || !keys.includes(key))) return fail(code);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) return fail(code);
  }
  return input as Record<string, unknown>;
}

export function list<T>(input: unknown, parse: (value: unknown) => T, code: FeaturedPricingErrorCode): readonly T[] {
  if (!Array.isArray(input)) return fail(code);
  return Object.freeze(Array.from(input, parse));
}
export function unique<T>(items: readonly T[], key: (value: T) => string, code: FeaturedPricingErrorCode): readonly T[] {
  if (new Set(items.map(key)).size !== items.length) return fail(code);
  return items;
}
export function token(input: unknown, code: FeaturedPricingErrorCode): string {
  if (typeof input !== "string" || !/^[a-z][a-z0-9_-]{0,63}$/.test(input)) return fail(code);
  return input;
}
export function boolean(input: unknown, code: FeaturedPricingErrorCode): boolean {
  if (typeof input !== "boolean") return fail(code);
  return input;
}
export function positiveInteger(input: unknown, code: FeaturedPricingErrorCode): number {
  if (typeof input !== "number" || !Number.isSafeInteger(input) || input <= 0) return fail(code);
  return input;
}
export function seconds(input: unknown, code: FeaturedPricingErrorCode): number {
  const value = positiveInteger(input, code);
  if (!Number.isSafeInteger(value * 1000)) return fail(code);
  return value;
}
export function country(input: unknown, code: FeaturedPricingErrorCode): string {
  if (!isLocationCountry(input)) return fail(code);
  return input;
}
export function kind(input: unknown, code: FeaturedPricingErrorCode): FeaturedOfferKind {
  if (input !== "listing" && input !== "horse_offer" && input !== "service" && input !== "job") return fail(code);
  return input;
}
export function timestamp(input: unknown, code: FeaturedPricingErrorCode): string {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(input)
    || input.startsWith("0000-")) return fail(code);
  const milliseconds = Date.parse(input);
  const canonical = input.length === 20 ? input.slice(0, -1) + ".000Z" : input;
  if (!Number.isSafeInteger(milliseconds) || new Date(milliseconds).toISOString() !== canonical) return fail(code);
  return canonical;
}
export function unavailable(reason: import("./model").FeaturedPricingUnavailable["reason"]): import("./model").FeaturedPricingUnavailable {
  return Object.freeze({ status: "unavailable", reason });
}
