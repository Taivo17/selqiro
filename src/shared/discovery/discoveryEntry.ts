import { readHomeDiscoveryTab } from "./discoveryLocation";

export type DiscoveryEntrySearchParams = Record<string, string | string[] | undefined>;

/** Entry aliases keep the supplied search intact for the canonical page's validators. */
export function discoveryEntryHref(values: DiscoveryEntrySearchParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "string") params.append(key, value);
    else if (Array.isArray(value)) for (const item of value) params.append(key, item);
  }

  // Previously shared home URLs may explicitly identify services or jobs.
  const tab = readHomeDiscoveryTab(params);
  params.delete("tab");
  const query = params.toString();
  return `/v2/${tab}${query ? `?${query}` : ""}`;
}
