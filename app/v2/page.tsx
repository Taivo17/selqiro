import { redirect } from "next/navigation";
import { discoveryEntryHref, type DiscoveryEntrySearchParams } from "../../src/shared/discovery/discoveryEntry";

export default async function V2EntryPage({ searchParams }: {
  searchParams: Promise<DiscoveryEntrySearchParams>;
}) {
  redirect(discoveryEntryHref(await searchParams));
}
