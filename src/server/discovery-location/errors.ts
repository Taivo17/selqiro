import "server-only";

export type DiscoveryLocationFailure = "invalid" | "forbidden" | "not_found" | "selectionExpired" | "rateLimited" | "unavailable";
export class DiscoveryLocationError extends Error {
  constructor(readonly code: DiscoveryLocationFailure, readonly retryAfterSeconds?: number) {
    super(code); this.name = "DiscoveryLocationError";
  }
}
export function discoveryLocationFail(code: DiscoveryLocationFailure, retryAfterSeconds?: number): never {
  throw new DiscoveryLocationError(code, retryAfterSeconds);
}
export function discoveryDatabaseError(value: unknown): DiscoveryLocationError {
  const row = value as {code?: unknown; message?: unknown} | null;
  if (row?.code === "22023" && row.message === "DISCOVERY_LOCATION_INVALID") return new DiscoveryLocationError("invalid");
  if (row?.code === "54000" && row.message === "DISCOVERY_LOCATION_RATE_LIMITED") return new DiscoveryLocationError("rateLimited", 60);
  // Capacity, unknown SQL diagnostics and transport failures are not proof that
  // a caller supplied an invalid location. Never return their private details.
  return new DiscoveryLocationError("unavailable");
}
