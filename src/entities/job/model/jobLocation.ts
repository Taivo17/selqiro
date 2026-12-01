import { parseSelectedLocation, sameSelectedLocation, type SelectedLocation } from "../../location/model/location";
import { jobRecord, sameJobValue } from "./jobContent";
import { parseJobMutation, parseOwnerJob } from "./jobParsers";
import { JobError, type JobActor, type JobIntent, type JobMutation, type JobReceipt, type OwnerJob } from "./types";

export type OwnerJobWithLocation = Readonly<{job: OwnerJob; location: SelectedLocation | null}>;
export type JobLocationMutation = Readonly<Omit<JobMutation, "schema_version"> & {schema_version: 2; location: SelectedLocation | null}>;
export type JobWriteResult = JobMutation | JobLocationMutation;
export type JobLocationReceipt = Readonly<Omit<JobReceipt, "result"> & {result: JobLocationMutation | null}>;
export function hasJobLocation(intent: JobIntent): boolean {
  return intent.operation === "save" && Object.hasOwn(intent.input, "location");
}
function location(value: unknown): SelectedLocation | null {
  if (value === null) return null;
  const parsed = parseSelectedLocation(value);
  if (!parsed) throw new JobError("unknown");
  return parsed;
}
export function parseOwnerJobWithLocation(value: unknown, actor: JobActor, expectedId?: string): OwnerJobWithLocation {
  const row = jobRecord(value, ["job", "location"]);
  return Object.freeze({job: parseOwnerJob(row.job, actor, expectedId), location: location(row.location)});
}
/** V1 contracts stay byte-for-byte strict; only an explicit location intent accepts V2. */
export function parseJobLocationMutation(value: unknown, intent: JobIntent): JobLocationMutation {
  if (!hasJobLocation(intent) || intent.operation !== "save" || !intent.input.location) throw new JobError("unknown");
  const row = jobRecord(value, ["schema_version", "actor_user_id", "identity_id", "request_key", "operation", "job", "changed", "location"]);
  if (row.schema_version !== 2) throw new JobError("unknown");
  const {location: point, ...legacy} = row;
  const parsed = parseJobMutation({...legacy, schema_version: 1}, intent), selected = location(point), command = intent.input.location;
  if (command.action === "select" && !sameSelectedLocation(command.selection.location, selected)
    || command.action === "clear" && selected !== null) throw new JobError("unknown");
  return Object.freeze({...parsed, schema_version: 2, location: selected});
}
export function parseJobLocationReceipt(value: unknown, intent: JobIntent): JobLocationReceipt {
  if (!hasJobLocation(intent)) throw new JobError("unknown");
  const row = jobRecord(value, ["schema_version", "actor_user_id", "identity_id", "request_key", "found", "operation", "request", "result"]);
  if (row.schema_version !== 1 || row.actor_user_id !== intent.actor.userId || row.identity_id !== intent.actor.identityId
    || row.request_key !== intent.requestKey || typeof row.found !== "boolean") throw new JobError("unknown");
  if (!row.found) {
    if (row.operation !== null || row.request !== null || row.result !== null) throw new JobError("unknown");
    return Object.freeze({...row}) as JobLocationReceipt;
  }
  if (row.operation !== intent.operation || !sameJobValue(row.request, intent.input)) throw new JobError("unknown");
  return Object.freeze({...row, result: parseJobLocationMutation(row.result, intent)}) as JobLocationReceipt;
}
