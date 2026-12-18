export type FeaturedOfferKind = "listing" | "horse_offer" | "service" | "job";
export type FeaturedOfferRef = Readonly<{kind: FeaturedOfferKind; offerId: string}>;
export type FeaturedManagementActor = Readonly<{expectedUserId: string; expectedIdentityId: string}>;
export type FeaturedStatusRequest = FeaturedManagementActor & Readonly<{offers: readonly FeaturedOfferRef[]}>;
export type FeaturedGrantCommand = FeaturedManagementActor & FeaturedOfferRef & Readonly<{
  action: "grant"; operationId: string; startsAt: string; endsAt: string}>;
export type FeaturedRevokeCommand = FeaturedManagementActor & FeaturedOfferRef & Readonly<{
  action: "revoke"; operationId: string; entitlementId: string}>;
export type FeaturedCommand = FeaturedGrantCommand | FeaturedRevokeCommand;
export type FeaturedStatusItem = FeaturedOfferRef & Readonly<{eligible: boolean; canActivate: boolean; canRevoke: boolean;
  status: "none" | "active" | "scheduled" | "unavailable"; entitlementId: string | null;
  startsAt: string | null; endsAt: string | null; otherEntitlementCount: number}>;
export type FeaturedStatusResponse = Readonly<{schemaVersion: 1; actorUserId: string; identityId: string;
  canManage: boolean; mode: "test"; readAt: string; items: readonly FeaturedStatusItem[]}>;
export type FeaturedOperationResponse = Readonly<{schemaVersion: 1; actorUserId: string; identityId: string;
  action: "grant" | "revoke"; operationId: string; kind: FeaturedOfferKind; offerId: string;
  outcome: "applied" | "replayed" | "unchanged" | "observed" | "not_found"; readAt: string;
  receipt: Readonly<{entitlementId: string; startsAt: string; endsAt: string;
    state: "active" | "scheduled" | "expired" | "revoked"}> | null}>;
export type FeaturedManagementErrorCode = "invalid" | "unauthorized" | "context_changed" | "forbidden" | "unavailable" | "offer_unavailable"
  | "conflict" | "outcome_unknown" | "configuration";
export class FeaturedManagementError extends Error {
  constructor(readonly code: FeaturedManagementErrorCode) {super(code); this.name = "FeaturedManagementError";}
}
export const FEATURED_MANAGEMENT_LIMITS = Object.freeze({offers: 60, requestBytes: 16384, responseBytes: 65536});
const fail = (): never => {throw new FeaturedManagementError("invalid");};
const object = (value: unknown): Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value)
  ? value as Record<string, unknown> : fail();
const keys = (value: Record<string, unknown>, expected: readonly string[]) => {
  if (Object.keys(value).length !== expected.length || expected.some(key => !Object.hasOwn(value, key))) fail();
};
export function isFeaturedUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
    && value !== "00000000-0000-0000-0000-000000000000";
}
export function isFeaturedTimestamp(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value)
    && !value.startsWith("0000-") && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value.slice(0, 10);
}
function actor(value: Record<string, unknown>): FeaturedManagementActor {
  if (!isFeaturedUuid(value.expectedUserId) || !isFeaturedUuid(value.expectedIdentityId)) return fail();
  return {expectedUserId: value.expectedUserId, expectedIdentityId: value.expectedIdentityId};
}
function ref(value: Record<string, unknown>): FeaturedOfferRef {
  const {kind, offerId} = value;
  if (typeof offerId !== "string") return fail();
  if (kind === "listing") {
    if (!/^[1-9][0-9]{0,18}$/.test(offerId) || (offerId.length === 19 && offerId > "9223372036854775807")) return fail();
  } else if (!["horse_offer", "service", "job"].includes(String(kind)) || !isFeaturedUuid(offerId)) return fail();
  return {kind: kind as FeaturedOfferKind, offerId};
}
export const featuredOfferKey = (value: FeaturedOfferRef): string => `${value.kind}:${value.offerId}`;
export function parseFeaturedStatusRequest(input: unknown): FeaturedStatusRequest {
  const value = object(input); keys(value, ["expectedUserId", "expectedIdentityId", "offers"]);
  if (!Array.isArray(value.offers) || value.offers.length > FEATURED_MANAGEMENT_LIMITS.offers) return fail();
  const offers = value.offers.map(item => {const raw = object(item); keys(raw, ["kind", "offerId"]); return ref(raw);});
  if (new Set(offers.map(featuredOfferKey)).size !== offers.length) return fail();
  return {...actor(value), offers};
}
export function parseFeaturedCommand(input: unknown): FeaturedCommand {
  const value = object(input), common = ["expectedUserId", "expectedIdentityId", "action", "operationId", "kind", "offerId"];
  if (!isFeaturedUuid(value.operationId)) return fail();
  const base = {...actor(value), ...ref(value), operationId: value.operationId};
  if (value.action === "grant") {
    keys(value, [...common, "startsAt", "endsAt"]);
    if (!isFeaturedTimestamp(value.startsAt) || !isFeaturedTimestamp(value.endsAt)
      || Date.parse(value.startsAt) >= Date.parse(value.endsAt)) return fail();
    return {...base, action: "grant", startsAt: value.startsAt, endsAt: value.endsAt};
  }
  if (value.action !== "revoke" || !isFeaturedUuid(value.entitlementId)) return fail();
  keys(value, [...common, "entitlementId"]);
  return {...base, action: "revoke", entitlementId: value.entitlementId};
}
function response<T>(body: () => T): T {
  try {return body();} catch (error) {
    if (error instanceof FeaturedManagementError && error.code === "context_changed") throw error;
    throw new FeaturedManagementError("outcome_unknown");
  }
}
function responseActor(raw: Record<string, unknown>, expected: FeaturedManagementActor) {
  if (raw.schemaVersion !== 1 || !isFeaturedUuid(raw.actorUserId) || !isFeaturedUuid(raw.identityId) || !isFeaturedTimestamp(raw.readAt)) fail();
  if (raw.actorUserId !== expected.expectedUserId || raw.identityId !== expected.expectedIdentityId)
    throw new FeaturedManagementError("context_changed");
}
export function parseFeaturedStatusResponse(input: unknown, request: FeaturedStatusRequest): FeaturedStatusResponse {
  return response(() => {
    const raw = object(input); keys(raw, ["schemaVersion", "actorUserId", "identityId", "canManage", "mode", "readAt", "items"]);
    responseActor(raw, request);
    if (typeof raw.canManage !== "boolean" || raw.mode !== "test" || !Array.isArray(raw.items)
      || raw.items.length !== (raw.canManage ? request.offers.length : 0)) return fail();
    const expected = new Set(request.offers.map(featuredOfferKey)), observed = new Set<string>();
    const items = raw.items.map(value => {
      const item = object(value); keys(item, ["kind", "offerId", "eligible", "canActivate", "canRevoke", "status", "entitlementId", "startsAt", "endsAt", "otherEntitlementCount"]);
      const offer = ref(item), key = featuredOfferKey(offer);
      if (!expected.has(key) || observed.has(key) || typeof item.eligible !== "boolean" || typeof item.canActivate !== "boolean"
        || typeof item.canRevoke !== "boolean" || !Number.isSafeInteger(item.otherEntitlementCount) || (item.otherEntitlementCount as number) < 0) return fail();
      observed.add(key);
      if (item.entitlementId === null) {
        if (item.startsAt !== null || item.endsAt !== null || item.canRevoke || item.otherEntitlementCount !== 0
          || item.status !== (item.eligible ? "none" : "unavailable") || item.canActivate !== item.eligible) return fail();
      } else {
        if (!isFeaturedUuid(item.entitlementId) || !isFeaturedTimestamp(item.startsAt) || !isFeaturedTimestamp(item.endsAt)
          || Date.parse(item.startsAt) >= Date.parse(item.endsAt) || Date.parse(item.endsAt) <= Date.parse(raw.readAt as string)
          || item.status !== (Date.parse(item.startsAt) > Date.parse(raw.readAt as string) ? "scheduled" : "active")
          || item.canActivate || !item.canRevoke) return fail();
      }
      return {...offer, eligible: item.eligible, canActivate: item.canActivate, canRevoke: item.canRevoke,
        status: item.status, entitlementId: item.entitlementId, startsAt: item.startsAt, endsAt: item.endsAt,
        otherEntitlementCount: item.otherEntitlementCount} as FeaturedStatusItem;
    });
    return {schemaVersion: 1, actorUserId: raw.actorUserId as string, identityId: raw.identityId as string,
      canManage: raw.canManage, mode: "test", readAt: raw.readAt as string, items};
  });
}
export function parseFeaturedOperationResponse(input: unknown, command: FeaturedCommand): FeaturedOperationResponse {
  return response(() => {
    const raw = object(input); keys(raw, ["schemaVersion", "actorUserId", "identityId", "action", "operationId", "kind", "offerId", "outcome", "receipt", "readAt"]);
    responseActor(raw, command);
    if (raw.action !== command.action || raw.operationId !== command.operationId || raw.kind !== command.kind || raw.offerId !== command.offerId
      || !["applied", "replayed", "unchanged", "observed", "not_found"].includes(String(raw.outcome))) return fail();
    if (raw.outcome === "unchanged" && command.action !== "revoke") return fail();
    if (raw.outcome === "not_found") {
      if (raw.receipt !== null) return fail();
    } else {
      const receipt = object(raw.receipt); keys(receipt, ["entitlementId", "startsAt", "endsAt", "state"]);
      if (!isFeaturedUuid(receipt.entitlementId) || !isFeaturedTimestamp(receipt.startsAt) || !isFeaturedTimestamp(receipt.endsAt)
        || Date.parse(receipt.startsAt) >= Date.parse(receipt.endsAt) || !["active", "scheduled", "expired", "revoked"].includes(String(receipt.state))) return fail();
      if (command.action === "grant" && (Date.parse(receipt.startsAt) !== Date.parse(command.startsAt) || Date.parse(receipt.endsAt) !== Date.parse(command.endsAt))) return fail();
      if (command.action === "revoke" && (receipt.entitlementId !== command.entitlementId || receipt.state !== "revoked")) return fail();
      if (receipt.state !== "revoked" && receipt.state !== (Date.parse(receipt.endsAt) <= Date.parse(raw.readAt as string)
        ? "expired" : Date.parse(receipt.startsAt) > Date.parse(raw.readAt as string) ? "scheduled" : "active")) return fail();
    }
    return raw as unknown as FeaturedOperationResponse;
  });
}
