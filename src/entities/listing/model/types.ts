import type { ListingOfferTerms } from "./listingOfferTerms";
import type { ListingCondition as CanonicalListingCondition } from "./listingCondition";

/** Public read models retain unknown historical text without inventing a canonical selection. */
export type ListingCondition = CanonicalListingCondition | (string & {});

export type ProductListingCard = {
  /** Current read contracts always supply a validated value or historical null. */
  terms?: ListingOfferTerms | null;
  id: string;
  title: string;
  description: string | null;
  priceLabel: string;
  /** Display-only clarification, never an editable price or a persisted field. */
  priceNote?: string | null;
  priceLabelKey?: "ask_price" | "free" | "negotiable";
  priceNoteKey?: "unspecified_currency";
  priceAmount: number | string | null;
  currency: string | null;
  imageUrl: string | null;
  category: string | null;
  subcategory: string | null;
  condition: ListingCondition | null;
  locationLabel: string;
  distanceLabel: string | null;
  sellerName: string;
  sellerAvatarUrl: string | null;
  sellerSlug: string | null;
  sellerType: string | null;
  isHighlighted: boolean;
  href: string;
};

export type ListingImage = {
  id?: string;
  thumb_url?: string | null;
  medium_url?: string | null;
  original_url?: string | null;
  is_primary?: boolean | null;
  sort_order?: number | null;
};

export type ProductListingDetail = ProductListingCard & {
  /** Unformatted stored text; display labels must never hydrate editable fields. */
  rawPrice: string | null;
  userId: string | null;
  identityId: string | null;
  country: string | null;
  city: string | null;
  rawLocation: string | null;
  listingLat: number | null;
  listingLng: number | null;
  details: Record<string, unknown>;
  images: ListingImage[];
  createdAt: string | null;
  activeUntil: string | null;
  status: string | null;
};

export type MyIdentityListingCard = ProductListingCard & {
  status: "active" | "paused" | "sold" | string;
  activeUntil: string | null;
  daysLeft: number | null;
};
