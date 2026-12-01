import "server-only";
import { jobRecord } from "../../entities/job/model/jobContent";
import { parseJobIntent } from "../../entities/job/model/jobIntent";
import { parseJobLocationMutation } from "../../entities/job/model/jobLocation";
import { JobError, type JobActor } from "../../entities/job/model/types";
import { boundedMediaFetch, checkedMediaOrigin, type MessageMediaConfig, type MessageMediaFetch } from "../messaging-media/transport";
import { LocationError } from "../profile-location/errors";
import { prepareOfferLocationCommand } from "../offer-location/selection";
import { createOfferLocationTransport } from "../offer-location/transport";

export function jobLocationFailure(error: unknown): JobError {
  if (error instanceof JobError) return error;
  if (error instanceof LocationError) return new JobError(error.code === "selectionExpired" ? "selectionExpired"
    : ["forbidden", "authChanged", "actorChanged"].includes(error.code) ? "forbidden"
    : error.code === "conflict" ? "conflict" : error.code === "invalid" ? "invalid" : "unknown");
  return new JobError("unknown");
}
function databaseFailure(value: unknown): JobError {
  const row = value as {code?: string; message?: string} | null;
  if (row?.code === "22023" && row.message === "LOCATION_SELECTION_EXPIRED") return new JobError("selectionExpired");
  if (row?.code === "22023" && row.message === "job_request_conflict") return new JobError("conflict");
  return new JobError(row?.code === "42501" ? "forbidden" : row?.code === "40001" ? "conflict"
    : row?.code === "22023" || row?.code === "23514" ? "invalid" : row?.code === "55000" ? "policy" : "unknown");
}
export function createJobLocationService(config: MessageMediaConfig & {appOrigin: string},
  options: {fetcher?: MessageMediaFetch; now?: () => number} = {}) {
  const fetcher = options.fetcher ?? fetch, origin = checkedMediaOrigin(config.projectOrigin);
  const transport = createOfferLocationTransport(config, fetcher);
  return Object.freeze({
    async save(token: string, value: unknown, signal: AbortSignal) {
      try {
        const raw = jobRecord(value), actor = jobRecord(raw.actor, ["userId", "identityId"]);
        const intent = parseJobIntent(value, actor as JobActor);
        if (intent.operation !== "save" || !intent.input.location) throw new JobError("invalid");
        await transport.authenticate(token, intent.actor.userId, signal);
        const command = await prepareOfferLocationCommand(config, token, intent.actor, "job", intent.requestKey,
          intent.input.location, signal, options);
        if (signal.aborted) throw new JobError("unknown");
        const response = await boundedMediaFetch(fetcher, `${origin}/rest/v1/rpc/save_my_job_with_location_v2`, {method: "POST",
          headers: {apikey: config.publicKey, authorization: `Bearer ${token}`, "content-type": "application/json"},
          body: JSON.stringify({p_expected_user_id: intent.actor.userId, p_expected_identity_id: intent.actor.identityId,
            p_request_key: intent.requestKey, p_request: intent.input, p_location_command: command})}, 262144, signal);
        let result: unknown;
        try {result = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(response.bytes));} catch {throw new JobError("unknown");}
        if (response.status !== 200) throw databaseFailure(result);
        return parseJobLocationMutation(result, intent);
      } catch (error) {throw jobLocationFailure(error);}
    },
  });
}
