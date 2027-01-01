import { CATEGORY_TREE } from "../../../../lib/categories";
import { editRecord, validateListingEditKey, validEditUuid,
  type ListingEditKey, type ListingEditProblem } from "./listingEditSnapshot";
import { listingDetailFields, validListingDetailText } from "./listingDetailFields";
import { parseSelectedLocation, sameSelectedLocation, type SelectedLocation } from "../../location/model/location";
import { parseOfferLocationCommand, type OfferLocationCommand } from "../../location/model/offerLocation";

export type ListingDetailsSnapshot = Readonly<{
  schema_version: 1; listing_id: string; identity_id: string; baseline: string;
  category_path: readonly string[]; fields: Readonly<Record<string, string>>;
  location: SelectedLocation | null; country: string | null; city: string | null;
}>;
export type ListingDetailsCommand = Readonly<{key: ListingEditKey; baseline: ListingDetailsSnapshot;
  requestKey: string; changes: Readonly<Record<string, string>>; location: OfferLocationCommand}>;
export type ListingDetailsProblem = ListingEditProblem | "selectionExpired";
export class ListingDetailsError extends Error {
  constructor(readonly code: ListingDetailsProblem) { super(code); this.name = "ListingDetailsError"; }
}
const ensure = (value: unknown) => { if (!value) throw new ListingDetailsError("unknown"); };
function rawText(value: unknown): string | null {
  ensure(value === null || typeof value === "string" && value.length <= 65536); return value as string | null;
}
/** Only the category's editable projection crosses this boundary. The opaque
 * server baseline covers the complete raw row, including undisplayed legacy keys. */
export function parseListingDetailsSnapshot(value: unknown, key: ListingEditKey): ListingDetailsSnapshot {
  validateListingEditKey(key);
  const row = editRecord(value, ["schema_version", "listing_id", "identity_id", "baseline", "category_path",
    "fields", "location", "country", "city"]);
  ensure(row.schema_version === 1 && row.listing_id === key.listingId && row.identity_id === key.identityId
    && typeof row.baseline === "string" && /^[a-f0-9]{64}$/.test(row.baseline));
  const raw = row.category_path;
  if (!Array.isArray(raw)) throw new ListingDetailsError("unknown");
  // The details RPC includes an empty subcategory for a top-level leaf.
  // Never remove gaps in a longer path or change the server's baseline.
  const path = raw.length === 2 && raw[1] === ""
    && CATEGORY_TREE.some(node => node.value === raw[0] && !node.children?.length) ? [raw[0]] : raw;
  ensure(path.length <= 3 && path.every(part => typeof part === "string" && /^[a-z0-9_]{1,100}$/.test(part)));
  const category_path: readonly string[] = Object.freeze([...path]);
  const fieldNames = listingDetailFields(category_path).map(field => field.key);
  const fields = editRecord(row.fields, fieldNames);
  ensure(Object.values(fields).every(value => typeof value === "string" && value.length <= 65536));
  const location = row.location === null ? null : parseSelectedLocation(row.location);
  ensure(row.location === null || location !== null);
  const country = rawText(row.country), city = rawText(row.city);
  ensure(!location || country === location.country_name && city === location.place_name);
  return Object.freeze({schema_version: 1, listing_id: key.listingId, identity_id: key.identityId,
    baseline: String(row.baseline), category_path, fields: Object.freeze({...fields}) as Readonly<Record<string, string>>,
    location, country, city});
}
export function parseListingDetailsRead(value: unknown, key: ListingEditKey): ListingDetailsSnapshot {
  const row = editRecord(value, ["schema_version", "actor_id", "snapshot"]);
  ensure(row.schema_version === 1 && row.actor_id === key.userId);
  return parseListingDetailsSnapshot(row.snapshot, key);
}
export function bindListingDetailsCommand(command: ListingDetailsCommand): ListingDetailsCommand {
  validateListingEditKey(command.key);
  const baseline = parseListingDetailsSnapshot(command.baseline, command.key);
  if (!validEditUuid(command.requestKey) || !command.changes || typeof command.changes !== "object"
    || Array.isArray(command.changes) || Object.entries(command.changes).some(([key, value]) =>
      !Object.hasOwn(baseline.fields, key) || !validListingDetailText(value, key))) throw new ListingDetailsError("invalid");
  let location: OfferLocationCommand;
  try { location = parseOfferLocationCommand(command.location); } catch { throw new ListingDetailsError("invalid"); }
  return Object.freeze({key: Object.freeze({...command.key}), baseline, requestKey: command.requestKey,
    changes: Object.freeze({...command.changes}), location});
}
export function listingDetailsArguments(command: ListingDetailsCommand): Record<string, unknown> {
  const c = bindListingDetailsCommand(command);
  return {p_listing_id: c.key.listingId, p_expected_identity_id: c.key.identityId, p_expected_actor_id: c.key.userId,
    p_request_key: c.requestKey, p_expected_baseline: c.baseline.baseline,
    p_detail_changes: c.changes, p_location_command: c.location};
}
export function parseListingDetailsSaved(value: unknown, command: ListingDetailsCommand): ListingDetailsSnapshot {
  const row = editRecord(value, ["schema_version", "actor_id", "changed", "snapshot"]);
  ensure(row.schema_version === 1 && row.actor_id === command.key.userId && typeof row.changed === "boolean");
  const snapshot = parseListingDetailsSnapshot(row.snapshot, command.key);
  ensure(JSON.stringify(snapshot.category_path) === JSON.stringify(command.baseline.category_path));
  for (const [key, prior] of Object.entries(command.baseline.fields))
    ensure(snapshot.fields[key] === (Object.hasOwn(command.changes, key) ? command.changes[key] : prior));
  const wanted = command.location.action === "select" ? command.location.selection.location
    : command.location.action === "keep" ? command.baseline.location : null;
  ensure(sameSelectedLocation(snapshot.location, wanted));
  ensure(snapshot.country === (command.location.action === "keep" ? command.baseline.country : wanted?.country_name ?? null)
    && snapshot.city === (command.location.action === "keep" ? command.baseline.city : wanted?.place_name ?? null));
  ensure(row.changed ? snapshot.baseline !== command.baseline.baseline : snapshot.baseline === command.baseline.baseline);
  return snapshot;
}
export function classifyListingDetailsError(error: unknown): ListingDetailsError {
  if (error instanceof ListingDetailsError) return error;
  if (error && typeof error === "object") {
    const row = error as Record<string, unknown>;
    if (row.code === "40001" && row.message === "listing_details_conflict") return new ListingDetailsError("conflict");
    if (row.code === "22023" && row.message === "listing_details_location_expired") return new ListingDetailsError("selectionExpired");
    if (row.code === "42501") return new ListingDetailsError("forbidden");
    if (row.code === "22023" || row.code === "22P05") return new ListingDetailsError("invalid");
    if (row.code === "PGRST202" || row.code === "42883") return new ListingDetailsError("unavailable");
  }
  return new ListingDetailsError("unknown");
}
