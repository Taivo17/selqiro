import "server-only";
import { normalizeBusinessAddressText, sameBusinessAddressPoint, type BusinessAddressPoint } from "../../entities/location/model/businessAddress";
import { exactLocationKeys, sameSelectedLocation, type SelectedLocation } from "../../entities/location/model/location";
import { profileUuid, sameProfilePatch, validateProfilePatch } from "../../features/profile-editor/model/profileEditor";
import type { MessageMediaConfig, MessageMediaFetch } from "../messaging-media/transport";
import { createBusinessAddressProofs } from "./addressProof";
import { createBusinessAddressProvider } from "./addressProvider";
import { parseAddressProfileSnapshot, type AddressProfileSnapshot } from "./addressSnapshot";
import { locationFail } from "./errors";
import { createLocationProofs } from "./proof";
import { createLocationTransport } from "./transport";

type Actor = Readonly<{user_id: string; identity_id: string}>;
type DatabaseCommand = {action: "keep" | "clear"} | {action: "select"; selection_id: string};
type Config = MessageMediaConfig & Readonly<{appOrigin: string}>;
type Options = {fetcher?: MessageMediaFetch; now?: () => number; provider?: ReturnType<typeof createBusinessAddressProvider>;
  transport?: ReturnType<typeof createLocationTransport>};
function actor(value: Record<string, unknown>): Actor {
  if (!profileUuid(value.user_id) || !profileUuid(value.identity_id)) return locationFail("invalid");
  return {user_id: value.user_id, identity_id: value.identity_id};
}
const ownerArgs = (owner: Actor) => ({p_expected_user_id: owner.user_id, p_expected_identity_id: owner.identity_id});
const revision = (value: unknown) => value === null || profileUuid(value);

/** One profile save binds text, representative locality and optional business point. */
export function createBusinessAddressService(config: Config, apiKey: string | null, options: Options = {}) {
  const transport = options.transport ?? createLocationTransport(config, options.fetcher);
  const provider = options.provider ?? createBusinessAddressProvider(apiKey, options.fetcher);
  const proofs = createBusinessAddressProofs(config.serviceKey, config.projectOrigin, config.appOrigin, options.now);
  const localityProofs = createLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, options.now);
  async function current(owner: Actor, token: string, signal: AbortSignal) {
    if (signal.aborted) return locationFail("unknown");
    await transport.authenticate(token, owner.user_id, signal);
    if (signal.aborted) return locationFail("unknown");
    return parseAddressProfileSnapshot(await transport.rpc("get_my_profile_editor_v3", ownerArgs(owner), token, signal),
      {userId: owner.user_id, identityId: owner.identity_id});
  }
  function locality(command: unknown, before: AddressProfileSnapshot, owner: Actor, allowClear: boolean): SelectedLocation | null {
    if (exactLocationKeys(command, ["action"]) && command.action === "keep") return before.location;
    if (allowClear && exactLocationKeys(command, ["action"]) && command.action === "clear") return null;
    if (exactLocationKeys(command, ["action", "proof"]) && command.action === "select") return localityProofs.verify(command.proof, owner);
    return locationFail("invalid");
  }
  async function reserveLookup(owner: Actor, signal: AbortSignal) {
    const budget = await transport.rpc("reserve_profile_location_lookup_v1", ownerArgs(owner), null, signal);
    if (!exactLocationKeys(budget, ["allowed", "retry_after_seconds"]) || typeof budget.allowed !== "boolean"
      || !Number.isSafeInteger(budget.retry_after_seconds) || Number(budget.retry_after_seconds) < 0 || Number(budget.retry_after_seconds) > 86400) return locationFail("unknown");
    if (!budget.allowed) return locationFail("rateLimited");
  }
  return Object.freeze({
    async suggest(token: string, value: unknown, signal: AbortSignal) {
      if (!exactLocationKeys(value, ["user_id", "identity_id", "expected_revision", "address_text", "location", "language"])) return locationFail("invalid");
      const owner = actor(value), addressText = normalizeBusinessAddressText(value.address_text);
      if (!revision(value.expected_revision) || !addressText || (value.language !== "en" && value.language !== "et")) return locationFail("invalid");
      const before = await current(owner, token, signal);
      if (before.profile.identity_type !== "business") return locationFail("forbidden");
      if (before.profile.revision !== value.expected_revision) return locationFail("conflict");
      const location = locality(value.location, before, owner, false);
      if (!location) return locationFail("invalid");
      if (!provider.configured) return locationFail("unavailable");
      if (signal.aborted) return locationFail("unknown");
      await reserveLookup(owner, signal);
      if (signal.aborted) return locationFail("unknown");
      const points = await provider.suggest(location, addressText, value.language, signal);
      if (signal.aborted) return locationFail("unknown");
      return {suggestions: points.map(point => proofs.issue(point, owner, {
        expected_revision: before.profile.revision, address_text: addressText, location}))};
    },
    async save(token: string, value: unknown, signal: AbortSignal) {
      if (!exactLocationKeys(value, ["user_id", "identity_id", "expected_revision", "patch", "location", "address_point"])) return locationFail("invalid");
      const owner = actor(value);
      if (!revision(value.expected_revision)) return locationFail("invalid");
      const before = await current(owner, token, signal);
      if (before.profile.revision !== value.expected_revision) return locationFail("conflict");
      const checked = validateProfilePatch(value.patch, before.profile.identity_type);
      if (!checked.patch) return locationFail("invalid");
      const expectedLocation = locality(value.location, before, owner, true);
      const locationCommand = value.location as {action: "keep" | "clear" | "select"};
      if (locationCommand.action === "keep") {
        if (checked.patch.country !== before.profile.country || checked.patch.city !== before.profile.city) return locationFail("invalid");
      } else if (locationCommand.action === "clear") {
        if (checked.patch.country !== "" || checked.patch.city !== "") return locationFail("invalid");
      } else if (!expectedLocation || checked.patch.country !== expectedLocation.country_name
        || checked.patch.city !== expectedLocation.place_name) return locationFail("invalid");
      let expectedPoint: BusinessAddressPoint | null;
      const command = value.address_point;
      let addressCommand: DatabaseCommand;
      if (exactLocationKeys(command, ["action"]) && command.action === "keep") {
        expectedPoint = before.address_point;
        if (expectedPoint && (checked.patch.address_text !== expectedPoint.address_text
          || !sameSelectedLocation(expectedLocation, before.location))) return locationFail("invalid");
        addressCommand = {action: "keep"};
      } else if (exactLocationKeys(command, ["action"]) && command.action === "clear") {
        expectedPoint = null; addressCommand = {action: "clear"};
      } else if (exactLocationKeys(command, ["action", "proof"]) && command.action === "select") {
        if (before.profile.identity_type !== "business" || checked.patch.location_visibility !== "exact" || !expectedLocation) return locationFail("invalid");
        expectedPoint = proofs.verify(command.proof, owner, {expected_revision: before.profile.revision,
          address_text: checked.patch.address_text, location: expectedLocation});
        addressCommand = {action: "select", selection_id: ""};
      } else return locationFail("invalid");
      // Validate both proofs before creating either short-lived database capability.
      let databaseLocation: DatabaseCommand = {action: locationCommand.action === "clear" ? "clear" : "keep"};
      if (locationCommand.action === "select") {
        if (signal.aborted) return locationFail("unknown");
        const selection = await transport.rpc("prepare_profile_location_v1", {...ownerArgs(owner), p_location: expectedLocation}, null, signal);
        if (!exactLocationKeys(selection, ["selection_id"]) || !profileUuid(selection.selection_id)) return locationFail("unknown");
        databaseLocation = {action: "select", selection_id: selection.selection_id};
      }
      if (addressCommand.action === "select") {
        if (signal.aborted) return locationFail("unknown");
        const selection = await transport.rpc("prepare_profile_address_point_v1", {...ownerArgs(owner),
          p_expected_revision: before.profile.revision, p_location: expectedLocation, p_point: expectedPoint}, null, signal);
        if (!exactLocationKeys(selection, ["selection_id"]) || !profileUuid(selection.selection_id)) return locationFail("unknown");
        addressCommand = {action: "select", selection_id: selection.selection_id};
      }
      if (signal.aborted) return locationFail("unknown");
      const after = parseAddressProfileSnapshot(await transport.rpc("save_my_profile_editor_v3", {...ownerArgs(owner),
        p_expected_revision: value.expected_revision, p_patch: checked.patch,
        p_location_command: databaseLocation, p_address_command: addressCommand}, token, signal),
      {userId: owner.user_id, identityId: owner.identity_id});
      if (after.profile.identity_type !== before.profile.identity_type || after.profile.revision === null
        || after.profile.revision === value.expected_revision || !sameProfilePatch(after.profile, checked.patch)
        || !sameSelectedLocation(after.location, expectedLocation) || !sameBusinessAddressPoint(after.address_point, expectedPoint)) return locationFail("unknown");
      return after;
    },
  });
}
