import "server-only";
import { exactLocationKeys, parseSelectedLocation, sameSelectedLocation } from "../../entities/location/model/location";
import { isOfferLocationKind, parseOfferLocationCommand, type DatabaseOfferLocationCommand, type OfferLocationActor,
  type OfferLocationCommand, type OfferLocationKind } from "../../entities/location/model/offerLocation";
import { profileUuid } from "../../features/profile-editor/model/profileEditor";
import type { MessageMediaConfig, MessageMediaFetch } from "../messaging-media/transport";
import { locationFail } from "../profile-location/errors";
import { createOfferLocationProofs } from "./proof";
import { createOfferLocationTransport } from "./transport";

/** A bound immutable command wins over proof expiry. A new command never trusts client coordinates. */
export async function prepareOfferLocationCommand(config: MessageMediaConfig & {appOrigin: string}, token: string,
  actor: OfferLocationActor, kind: OfferLocationKind, requestKey: string, input: OfferLocationCommand,
  signal: AbortSignal, options: {fetcher?: MessageMediaFetch; now?: () => number} = {}): Promise<DatabaseOfferLocationCommand> {
  if (!profileUuid(actor.userId) || !profileUuid(actor.identityId) || !profileUuid(requestKey) || !isOfferLocationKind(kind)) return locationFail("invalid");
  let command: OfferLocationCommand;
  try {command = parseOfferLocationCommand(input);} catch {return locationFail("invalid");}
  const transport = createOfferLocationTransport(config, options.fetcher);
  const owner = {p_expected_user_id: actor.userId, p_expected_identity_id: actor.identityId};
  const existing = await transport.rpc("get_my_offer_location_binding_v1", {...owner, p_offer_kind: kind, p_request_key: requestKey}, token, signal);
  if (!exactLocationKeys(existing, ["found", "location"]) || typeof existing.found !== "boolean") return locationFail("unknown");
  const retained = existing.location === null ? null : parseSelectedLocation(existing.location);
  if ((existing.location !== null && !retained) || (!existing.found && retained !== null)) return locationFail("unknown");
  if (existing.found) {
    if ((command.action === "select" && !sameSelectedLocation(command.selection.location, retained))
      || (command.action === "clear" && retained !== null)) return locationFail("conflict");
    return Object.freeze({action: "replay"});
  }
  if (command.action !== "select") return Object.freeze({action: command.action});
  const proofs = createOfferLocationProofs(config.serviceKey, config.projectOrigin, config.appOrigin, options.now);
  const location = proofs.verify(command.selection.proof, actor, kind);
  if (!sameSelectedLocation(location, command.selection.location)) return locationFail("invalid");
  if (signal.aborted) return locationFail("unknown");
  const prepared = await transport.rpc("prepare_profile_location_v1", {...owner, p_location: location}, null, signal);
  if (!exactLocationKeys(prepared, ["selection_id"]) || !profileUuid(prepared.selection_id)) return locationFail("unknown");
  return Object.freeze({action: "select", selection_id: prepared.selection_id});
}
