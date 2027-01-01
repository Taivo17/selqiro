import { ensure, listingId, record } from "../../../entities/listing/model/publicRead/priceRead";
import { parsePublicDetailV1 } from "../../../entities/listing/model/publicRead/publicDetailV1";
import { publicDetail } from "../../../entities/listing/model/publicRead/presentation";
import type { ProductListingDetail } from "../../../entities/listing/model/types";

export type SavedItem = { listing: ProductListingDetail; expiresAt: string };
export type SavedStatus = { saved: true; expiresAt: string } | { saved: false; expiresAt: null };
export type Change = "save" | "remove" | "status";

function expiry(date: unknown): string {
  ensure(typeof date === "string" && /^\d{4}-\d\d-\d\dT/.test(date) && Number.isFinite(Date.parse(date)));
  return date;
}

export function parseStatus(value: unknown, action: Change): SavedStatus {
  const result = record(value, ["action", "saved", "expires_at"]);
  ensure(result.action === action);
  if (result.saved === true) {
    ensure(action !== "remove");
    return { saved: true, expiresAt: expiry(result.expires_at) };
  }
  ensure(action !== "save" && result.saved === false && result.expires_at === null);
  return { saved: false, expiresAt: null };
}

export function parseList(value: unknown, previous: string | null): { items: SavedItem[]; cursor: string | null } {
  const { action, items, cursor } = record(value, ["action", "items", "cursor"]);
  ensure(action === "list" && Array.isArray(items) && items.length <= 12);
  ensure(cursor === null || (typeof cursor === "string" && cursor.length > 0 && cursor.length < 256 && cursor !== previous));
  const seen = new Set<string>();
  const entries = items.map((item: unknown) => {
    const row = record(item, ["listing_id", "detail", "expires_at"]);
    const id = listingId(row.listing_id);
    ensure(!seen.has(id));
    seen.add(id);
    const { item: detail } = parsePublicDetailV1(row.detail, id);
    ensure(detail !== null);
    return { listing: publicDetail(detail), expiresAt: expiry(row.expires_at) };
  });
  return { items: entries, cursor };
}
