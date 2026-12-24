import "server-only";
import {NODATA, Resolver} from "node:dns/promises";
import {BlockList, isIP} from "node:net";
import {normalizeAdvertisingDestination} from "../../entities/advertising-draft/model/destination";

export type PinnedAddress = Readonly<{address: string; family: 4 | 6}>;
const MAX_ANSWERS = 32;
const DNS_TIMEOUT_MS = 2000;

function subnets(family: "ipv4" | "ipv6", prefixes: readonly string[]) {
  const ranges = new BlockList();
  for (const prefix of prefixes) {
    const [address, bits] = prefix.split("/");
    ranges.addSubnet(address, Number(bits), family);
  }
  return ranges;
}

// IANA special-purpose registries, 2026-12-24. Exclude entire special ranges,
// including globally reachable exceptions, multicast and Azure's platform IP.
const excluded4 = subnets("ipv4", [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "168.63.129.16/32",
  "169.254.0.0/16", "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.31.196.0/24",
  "192.52.193.0/24", "192.88.99.0/24", "192.168.0.0/16", "192.175.48.0/24",
  "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/4", "240.0.0.0/4",
]);

// IANA IPv6 unicast assignments to regional registries only. New allocations
// require review. This excludes ULA, mapped IPv4, NAT64, Teredo and 6to4.
const allocated6 = subnets("ipv6", [
  "2001:200::/23", "2001:400::/22", "2001:800::/21", "2001:1200::/23", "2001:1400::/22",
  "2001:1800::/21", "2001:2000::/19", "2001:4000::/21", "2001:4800::/22", "2001:4c00::/23",
  "2001:5000::/20", "2001:8000::/18", "2003::/18", "2400::/11", "2600::/12",
  "2610::/23", "2620::/23", "2630::/12", "2800::/12", "2a00::/11", "2c00::/12",
]);
const excluded6 = subnets("ipv6", ["2001:db8::/32", "2620:4f:8000::/48"]);

function eligible(address: unknown, family: unknown): address is string {
  if (typeof address !== "string" || address.length > 39 || address.includes("%") || isIP(address) !== family) return false;
  if (family === 4) return !excluded4.check(address, "ipv4");
  if (family !== 6 || address.includes(".") || !allocated6.check(address, "ipv6") || excluded6.check(address, "ipv6")) return false;
  // Reject ISATAP interface identifiers in otherwise ordinary unicast ranges.
  const [left, right] = address.toLowerCase().split("::");
  const parts = left.split(":");
  if (right !== undefined) {
    const tail = right ? right.split(":") : [];
    while (parts.length + tail.length < 8) parts.push("0");
    parts.push(...tail);
  }
  return !([0, 0x200].includes(parseInt(parts[4], 16)) && parts[5] === "5efe");
}

/** Validate every address before returning one immutable pin. The transport
 * must dial this exact address, without resolving the hostname again. */
export function selectPublicAddress(records: unknown): PinnedAddress | null {
  try {
    if (!Array.isArray(records) || records.length < 1 || records.length > MAX_ANSWERS) return null;
    let selected: PinnedAddress | null = null;
    for (const record of records) {
      if (!record || typeof record !== "object" || Array.isArray(record)
        || Object.keys(record).length !== 2 || !Object.hasOwn(record, "address") || !Object.hasOwn(record, "family")) return null;
      const {address, family} = record;
      if ((family !== 4 && family !== 6) || !eligible(address, family)) return null;
      if (!selected || (selected.family === 6 && family === 4)) selected = Object.freeze({address, family});
    }
    return selected;
  } catch {return null;}
}

async function answers(resolver: Resolver, name: string, family: 4 | 6) {
  try {
    const values = await (family === 4 ? resolver.resolve4(name) : resolver.resolve6(name));
    if (!Array.isArray(values) || values.length > MAX_ANSWERS) throw new Error("Invalid DNS records");
    return values.map(address => ({address, family}));
  } catch (error) {
    // A name can lack one family. NXDOMAIN, timeouts and other failures
    // must not silently turn an incomplete answer into permission to dial.
    if ((error as NodeJS.ErrnoException | null)?.code === NODATA) return [];
    throw error;
  }
}

/** Isolated worker only. Caller supplies URL.hostname from the reviewed URL.
 * Every hop gets a new resolver and both queries use the absolute DNS name. */
export async function resolvePublicAddress(hostname: string, signal: AbortSignal): Promise<PinnedAddress | null> {
  let resolver: Resolver | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;
  try {
    if (!(signal instanceof AbortSignal) || signal.aborted || typeof hostname !== "string" || hostname.length > 253
      || !/^[a-z0-9.-]+$/.test(hostname) || normalizeAdvertisingDestination("https://" + hostname)?.domain !== hostname) return null;
    const deadline = performance.now() + DNS_TIMEOUT_MS;
    resolver = new Resolver({timeout: DNS_TIMEOUT_MS, tries: 1});
    const interrupted = new Promise<null>(resolve => {
      stop = () => resolve(null);
      signal.addEventListener("abort", stop, {once: true});
      timer = setTimeout(stop, DNS_TIMEOUT_MS);
    });
    const name = hostname + ".";
    const results = await Promise.race([interrupted,
      Promise.all([answers(resolver, name, 4), answers(resolver, name, 6)])]);
    if (!results || signal.aborted || performance.now() >= deadline) return null;
    return selectPublicAddress([...results[0], ...results[1]]);
  } catch {return null;}
  finally {
    clearTimeout(timer);
    if (stop) signal.removeEventListener("abort", stop);
    try {resolver?.cancel();} catch { /* No pending result may authorize a connection. */ }
  }
}
