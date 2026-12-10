import { redirect } from "next/navigation";
import { discoveryEntryHref, type DiscoveryEntrySearchParams } from "../src/shared/discovery/discoveryEntry";

// V1 stays retired. The portal opens the existing results without a landing form.
export default async function PortalEntryPage({ searchParams }: {
  searchParams: Promise<DiscoveryEntrySearchParams>;
}) {
  redirect(discoveryEntryHref(await searchParams));
}
