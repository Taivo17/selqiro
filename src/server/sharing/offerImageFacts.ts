import "server-only";
import { decimal, money } from "../../shared/sharing/shareMoney";
import { listingSharePrice } from "../../shared/sharing/listingShareTitle";
import type { HorsePrice } from "../../entities/horse-offer/model/publicHorse";
import type { JobContent } from "../../entities/job/model/types";
import type { PublicDetail } from "../../entities/listing/model/publicRead/publicDetailV1";
import { LOCATION_COUNTRY_DATA } from "../../entities/location/model/countries.generated";
import type { PublicServiceOffer } from "../../entities/service/model/publicService";

// Legacy city, location_label and region are free-text fields. Only render labels
// from this vocabulary, never a substring of the supplied text or a street.
// Outside the launch vocabulary we can still show a recognized public country.
const localities = [
  "Haapsalu", "Elva", "Jõgeva", "Jõhvi", "Keila", "Kiviõli", "Kohtla-Järve", "Kuressaare",
  "Kärdla", "Maardu", "Narva", "Otepää", "Paide", "Paldiski", "Põlva", "Pärnu", "Rakvere",
  "Rapla", "Saue", "Sillamäe", "Tallinn", "Tapa", "Tartu", "Türi", "Valga", "Viljandi", "Võru",
];
export function shareArea(country: string | null, city: string | null): string | undefined {
  if (!country) return undefined;
  const place = LOCATION_COUNTRY_DATA.find(c => country === c.code || country === c.en || country === c.et);
  if (!place) return undefined;
  if (place.code === "EE" && city) {
    const known = localities.find(value => value.toLowerCase() === city.toLowerCase());
    if (known) return known + " piirkond";
  }
  return place.et;
}

export function listingCardPrice({price, terms}: PublicDetail): string | undefined {
  return listingSharePrice({
    priceAmount: price.amount, currency: price.currency, terms,
    priceLabelKey: price.kind === "free" || price.kind === "negotiable" ? price.kind : undefined,
  });
}

export function horseCardPrice(price: HorsePrice): string | undefined {
  if (price.kind === "free") return "Tasuta";
  if (price.kind === "contact") return "Küsi hinda";
  if (price.amount === null) return undefined;
  const prefix = price.kind === "from" ? "Alates " : price.kind === "budget" ? "Eelarve kuni " : "";
  return prefix + money(decimal(price.amount), price.currency, price.period);
}

export function serviceCardPrice({priceType, priceAmount, currency}: PublicServiceOffer): string | undefined {
  if (priceType === "contact") return "Hind kokkuleppel";
  if (priceAmount === null) return undefined;
  const label = money(decimal(priceAmount), currency, priceType === "hourly" ? "hour" : null);
  return priceType === "from" ? "Alates " + label : label;
}

export function jobCardSalary(content: JobContent): string | undefined {
  const {salaryMin: min, salaryMax: max, salaryCurrency: currency, salaryPeriod: period} = content;
  if (!currency || !period) return undefined;
  if (min && max) return money(min === max ? decimal(min) : decimal(min) + "–" + decimal(max), currency, period);
  if (min) return money("Alates " + decimal(min), currency, period);
  if (max) return money("Kuni " + decimal(max), currency, period);
  return undefined;
}
