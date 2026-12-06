import { normalizeListingPriceWire, type ListingPriceInput } from "./listingPriceInput";
import { isListingCondition, isListingConditionCompatible } from "./listingCondition";
import { listingOfferTermsEqual, listingOfferTermsProblem, readListingOfferTerms, type ListingOfferTerms } from "./listingOfferTerms";
import { editEnsure, editRecord, ListingEditError, parseListingEditSnapshot, validateListingEditKey,
  type ListingEditKey, type ListingEditSnapshot, type ListingRawBasics } from "./listingEditSnapshot";

export type ListingEditableBasics = Readonly<{ title: string; description: string; condition: string | null }>;
export type ListingEditCommand = Readonly<{
  key: ListingEditKey; baseline: ListingEditSnapshot; basics: ListingEditableBasics;
  priceChange?: ListingPriceInput; termsChange?: ListingOfferTerms | null;
}>;
export type ListingEditSaved = Readonly<{ snapshot: ListingEditSnapshot; basicsChanged: boolean; priceChanged: boolean; termsChanged: boolean }>;
const equalBasics = (a: ListingRawBasics, b: ListingRawBasics) => a.title === b.title && a.description === b.description && a.condition === b.condition;
/** Reject NUL/unpaired surrogates before PostgreSQL jsonb decoding; count code points, not UTF-16 units. */
function validText(text: unknown): text is string {
  if (typeof text !== "string" || text.includes("\0")) return false;
  for (const ch of text) { const n = ch.codePointAt(0)!; if (n >= 0xd800 && n <= 0xdfff) return false; }
  return true;
}
export function normalizeListingEditableBasics(value: ListingEditableBasics): ListingEditableBasics {
  if (!value || !validText(value.title) || !validText(value.description)
    || Array.from(value.title).length > 1024 || Array.from(value.description).length > 5000
    || (value.condition !== null && !isListingCondition(value.condition))) throw new ListingEditError("invalid");
  const title = value.title.replace(/[ \t\r\n\f\v]+/g, " ").replace(/^ +| +$/g, "");
  const description = value.description.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, "");
  if (Array.from(title).length < 2 || Array.from(title).length > 140) throw new ListingEditError("invalid");
  return Object.freeze({ title, description, condition: value.condition });
}
/** Names and omission semantics match the closed SQL actor-bound adapter exactly. */
export function listingEditRpcArguments(command: ListingEditCommand): Record<string, unknown> {
  validateListingEditKey(command.key);
  const baseline = parseListingEditSnapshot(command.baseline, command.key);
  const basics = normalizeListingEditableBasics(command.basics);
  if (!isListingConditionCompatible(basics.condition, baseline.category_path)) throw new ListingEditError("invalid");
  // PostgreSQL jsonb adds spaces after three colons and two commas. No baseline trimming.
  if (new TextEncoder().encode(JSON.stringify(baseline.basics)).length + 5 > 65536) throw new ListingEditError("invalid");
  const args: Record<string, unknown> = {
    p_listing_id: command.key.listingId, p_expected_identity_id: command.key.identityId,
    p_expected_actor_id: command.key.userId, p_expected_basics: { ...baseline.basics }, p_basics: { ...basics },
  };
  if ((command.priceChange !== undefined) !== Object.hasOwn(command, "termsChange")) throw new ListingEditError("invalid");
  if (command.priceChange !== undefined) {
    const price = normalizeListingPriceWire(command.priceChange);
    let terms: ListingOfferTerms | null;
    try { terms = readListingOfferTerms(command.termsChange); }
    catch { throw new ListingEditError("invalid", "terms.invalid"); }
    if (baseline.terms !== null && terms === null) throw new ListingEditError("invalid", "terms.required");
    const problem = listingOfferTermsProblem(terms, price.kind, baseline.category_path, baseline.terms === null);
    if (problem) throw new ListingEditError("invalid", problem);
    args.p_terms_change = terms;
    args.p_expected_terms_revision = baseline.terms_revision;
    args.p_price_change = price;
    args.p_expected_price_revision = baseline.price.revision;
  }
  return args;
}
export function parseListingEditSaved(value: unknown, command: ListingEditCommand): ListingEditSaved {
  const r = editRecord(value, ["schema_version", "actor_id", "snapshot", "basics_changed", "price_changed", "terms_changed"]);
  editEnsure(r.schema_version === 2 && r.actor_id === command.key.userId
    && typeof r.basics_changed === "boolean" && typeof r.price_changed === "boolean" && typeof r.terms_changed === "boolean");
  const snapshot = parseListingEditSnapshot(r.snapshot, command.key);
  const normalized = normalizeListingEditableBasics(command.basics);
  editEnsure(equalBasics(snapshot.basics, normalized));
  editEnsure(r.basics_changed === !equalBasics(command.baseline.basics, normalized));
  const before = command.baseline.price;
  editEnsure(BigInt(snapshot.price.revision) >= BigInt(before.revision));
  editEnsure(BigInt(snapshot.terms_revision) >= BigInt(command.baseline.terms_revision));
  if (command.priceChange === undefined) {
    // A different session may have changed the price; accept the authoritative result,
    // but do not pretend this request changed or CAS-checked the omitted price.
    editEnsure(r.price_changed === false && r.terms_changed === false);
  } else {
    const expected = normalizeListingPriceWire(command.priceChange), actual = snapshot.price;
    editEnsure(actual.kind === expected.kind && actual.kind !== null);
    if (expected.kind === "fixed") editEnsure(actual.kind === "fixed" && actual.amount === expected.amount && actual.currency === expected.currency);
    const changed = before.kind !== expected.kind || (expected.kind === "fixed"
      && (before.kind !== "fixed" || before.amount !== expected.amount || before.currency !== expected.currency));
    editEnsure(r.price_changed === changed);
    editEnsure(BigInt(actual.revision) === BigInt(before.revision) + (changed ? BigInt(1) : BigInt(0)));
    const expectedTerms = readListingOfferTerms(command.termsChange);
    const termsChanged = !listingOfferTermsEqual(command.baseline.terms, expectedTerms);
    editEnsure(listingOfferTermsEqual(snapshot.terms, expectedTerms) && r.terms_changed === termsChanged);
    editEnsure(BigInt(snapshot.terms_revision) === BigInt(command.baseline.terms_revision) + (termsChanged ? BigInt(1) : BigInt(0)));
  }
  return Object.freeze({ snapshot, basicsChanged: r.basics_changed, priceChanged: r.price_changed, termsChanged: r.terms_changed });
}
