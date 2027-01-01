import type { ProductListingDetail } from "../../entities/listing/model/types";
import { decimal, money } from "./shareMoney";

type PriceFields = Pick<ProductListingDetail, "priceAmount" | "currency" | "priceLabelKey" | "terms">;

/** Both inputs come from the validated public read. Historical amounts have no
 * currency. Never parse a price label, title or description to supply one. */
export function listingSharePrice({priceAmount, currency, priceLabelKey, terms}: PriceFields) {
  const wanted = terms?.transaction_kind === "wanted";
  if (priceLabelKey === "free") return "Tasuta";
  if (priceLabelKey === "negotiable") return wanted ? "Eelarve kokkuleppel" : "Kokkuleppel";
  if (priceLabelKey || !currency || !/^[A-Z]{3}$/.test(currency)
    || typeof priceAmount !== "string" || !/^(0|[1-9]\d{0,17})(?:\.\d{0,2}[1-9])?$/.test(priceAmount)) return;
  if (terms?.transaction_kind === "rent" && !terms.rental_period) return;
  const label = money(decimal(priceAmount), currency, terms?.rental_period ?? null);
  return wanted ? "Eelarve kuni " + label : label;
}

/** Preserve the entire price and rental unit on short displays. The native
 * share sheet and social crawlers get the same title without an extra fetch. */
export function listingShareTitle(title: string, price?: string) {
  const clean = title.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() || "Selqiro";
  if (!price) return Array.from(clean).slice(0, 160).join("");
  const suffix = " · " + price;
  const name = clean.endsWith(suffix) ? clean.slice(0, -suffix.length) : clean;
  const limit = Math.max(12, 72 - Array.from(suffix).length);
  const chars = Array.from(name);
  return (chars.length > limit ? chars.slice(0, limit - 1).join("").trimEnd() + "…" : name) + suffix;
}
