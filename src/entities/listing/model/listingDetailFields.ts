import { CATEGORY_TREE } from "../../../../lib/categories";
import { getCategoryFields, type CategoryField } from "../../../../lib/categoryFields";

export const LISTING_ATTRIBUTE_KEYS = ["manufacturer", "part_number", "oem_number", "vehicle_brand",
  "vehicle_model", "vehicle_year", "engine"] as const;
const attributes: ReadonlySet<string> = new Set(LISTING_ATTRIBUTE_KEYS);

/** Creation and owner editing share the existing category registry and input limits. */
export function listingDetailFields(path: readonly string[]): readonly CategoryField[] {
  if (!Array.isArray(path) || path.length < 1 || path.length > 3) return [];
  type Node = Readonly<{value: string; children?: readonly Node[]}>;
  let choices: readonly Node[] = CATEGORY_TREE;
  for (const value of path) {
    const node = choices.find(item => item.value === value);
    if (!node) return [];
    choices = node.children ?? [];
  }
  return choices.length === 0 ? getCategoryFields(path[path.length - 1]).filter(field => field.key !== "condition") : [];
}
export function listingDetailMaxLength(key: string): number {
  return key === "vehicle_year" ? 20 : attributes.has(key) ? 160 : 1000;
}
export function validListingDetailText(value: unknown, key: string): value is string {
  return typeof value === "string" && !value.includes("\0") && Array.from(value).length <= listingDetailMaxLength(key)
    && Array.from(value).every(character => {
      const code = character.codePointAt(0)!; return code < 0xd800 || code > 0xdfff;
    });
}
