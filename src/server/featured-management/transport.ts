import "server-only";
import {FEATURED_MANAGEMENT_LIMITS, FeaturedManagementError, isFeaturedUuid} from "../../entities/featured-management/model/protocol";
import {boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch} from "../messaging-media/transport";

const RPCS = new Set(["get_my_featured_management_v1", "manage_my_featured_test_v1", "get_my_featured_test_operation_v1"]);
const FAILURES = {
  FEATURED_MANAGEMENT_INVALID: ["22023", "invalid"], FEATURED_TEST_INPUT_INVALID: ["22023", "invalid"],
  FEATURED_MANAGEMENT_CONTEXT_CHANGED: ["42501,40001", "context_changed"],
  FEATURED_MANAGEMENT_FORBIDDEN: ["42501", "forbidden"], FEATURED_TEST_FORBIDDEN: ["42501", "forbidden"],
  job_account_unavailable: ["42501", "forbidden"], FEATURED_MANAGEMENT_OFFER_UNAVAILABLE: ["42501", "offer_unavailable"],
  FEATURED_TEST_OFFER_UNAVAILABLE: ["42501", "offer_unavailable"], FEATURED_MANAGEMENT_CONFLICT: ["22023", "conflict"],
  FEATURED_TEST_REQUEST_CONFLICT: ["22023", "conflict"], FEATURED_TEST_PERIOD_OVERLAPS: ["22023", "conflict"],
} as const;
const active = (signal?: AbortSignal) => {if (signal?.aborted) throw new FeaturedManagementError("outcome_unknown");};
function parse(bytes: Uint8Array): unknown {
  try {return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));}
  catch {throw new FeaturedManagementError("outcome_unknown");}
}
async function safe<T>(work: () => Promise<T>): Promise<T> {
  try {return await work();} catch (error) {
    if (error instanceof FeaturedManagementError) throw error;
    throw new FeaturedManagementError("outcome_unknown");
  }
}
/** Bearer authentication is a separate verified read. Only the returned Auth id
 * may reach the narrow service RPC; no browser value chooses an administrator. */
export function createFeaturedManagementTransport(config: MessageMediaConfig, fetcher: MessageMediaFetch = fetch) {
  const origin = checkedMediaOrigin(config.projectOrigin);
  if ([config.publicKey, config.serviceKey].some(key => !key || key.length > 8192 || /\s/.test(key)))
    throw new FeaturedManagementError("configuration");
  return Object.freeze({
    authenticate(token: string, expectedUserId: string, signal?: AbortSignal) {return safe(async () => {
      active(signal);
      if (!/^[A-Za-z0-9._-]{1,8192}$/.test(token)) throw new FeaturedManagementError("unauthorized");
      const response = await boundedMediaFetch(fetcher, origin + "/auth/v1/user", {method: "GET",
        headers: {apikey: config.publicKey, authorization: "Bearer " + token}}, 65536, signal, 8000);
      active(signal);
      if (response.status !== 200) throw new FeaturedManagementError([401, 403].includes(response.status) ? "unauthorized" : "unavailable");
      const value = parse(response.bytes);
      const userId = value && typeof value === "object" && !Array.isArray(value) && "id" in value ? value.id : null;
      if (!isFeaturedUuid(userId)) throw new FeaturedManagementError("unauthorized");
      if (userId !== expectedUserId) throw new FeaturedManagementError("context_changed");
      return userId;
    });},
    rpc(name: string, args: object, signal?: AbortSignal) {return safe(async () => {
      active(signal);
      if (!RPCS.has(name)) throw new FeaturedManagementError("configuration");
      const response = await boundedMediaFetch(fetcher, origin + "/rest/v1/rpc/" + name, {method: "POST",
        headers: {apikey: config.serviceKey, authorization: "Bearer " + config.serviceKey, "content-type": "application/json"},
        body: JSON.stringify(args)}, FEATURED_MANAGEMENT_LIMITS.responseBytes, signal, 12000);
      active(signal);
      const value = parse(response.bytes);
      if (response.status !== 200) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const error = value as {message?: unknown; code?: unknown};
          if ([400, 403, 409, 422].includes(response.status) && typeof error.message === "string" && typeof error.code === "string"
            && Object.hasOwn(FAILURES, error.message)) {
            const [states, code] = FAILURES[error.message as keyof typeof FAILURES];
            if (states.split(",").includes(error.code)) throw new FeaturedManagementError(code);
          }
          if (response.status === 404 && error.code === "PGRST202") throw new FeaturedManagementError("unavailable");
        }
        throw new FeaturedManagementError("outcome_unknown");
      }
      return value;
    });},
  });
}
export type FeaturedManagementTransport = ReturnType<typeof createFeaturedManagementTransport>;
