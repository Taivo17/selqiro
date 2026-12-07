import { jobRecord, jobUuid } from "../../../entities/job/model/jobContent";
import { parseJobIntent, parseShownJobPolicies } from "../../../entities/job/model/jobIntent";
import type { JobActor, JobIntent, ShownJobPolicy } from "../../../entities/job/model/types";
import { hasJobLocation } from "../../../entities/job/model/jobLocation";
import { parseJobMutation } from "../../../entities/job/model/jobParsers";
import type { JobMutation } from "../../../entities/job/model/types";
import { bindEditableDraftBinding, type EditableDraftBinding } from "../../../shared/drafts/editableDraftStore";
export type JobPending = Readonly<{version: 1 | 2 | 3; actor: JobActor; scope: string; jobId: string | null; intent: JobIntent | null;
  publishNext: Readonly<{requestKey: string; policies: readonly ShownJobPolicy[]}> | null; reselectionRequired?: true;
  editorBinding?: EditableDraftBinding; confirmedPublication?: JobMutation}>;
export type JobPendingStore = {read: () => unknown; write: (value: JobPending) => void; clear: () => void};
export function parseJobPending(value: unknown, actor: JobActor, scope: string): JobPending | null {
  if (value === null) return null;
  const raw = jobRecord(value), r = jobRecord(raw, ["version", "actor", "scope", "jobId", "intent", "publishNext",
    ...([2,3].includes(Number(raw.version)) && Object.hasOwn(raw, "reselectionRequired") ? ["reselectionRequired"] : []),
    ...(raw.version === 3 && Object.hasOwn(raw, "editorBinding") ? ["editorBinding"] : []),
    ...(raw.version === 3 && Object.hasOwn(raw, "confirmedPublication") ? ["confirmedPublication"] : [])]), a = jobRecord(r.actor, ["userId", "identityId"]);
  if (![1,2,3].includes(r.version as number) || a.userId !== actor.userId || a.identityId !== actor.identityId || r.scope !== scope
    || !(r.jobId === null || jobUuid(r.jobId)) || scope !== "new" && r.jobId !== scope) throw new Error("job_storage_invalid");
  const intent = r.intent === null ? null : parseJobIntent(r.intent, actor);
  if (intent && (r.version === 1 && hasJobLocation(intent) || r.version === 2 && intent.operation === "save" && !hasJobLocation(intent))) throw new Error("job_storage_invalid");
  if (Object.hasOwn(r, "reselectionRequired") && (r.reselectionRequired !== true || intent?.operation !== "save"
    || intent.input.location?.action !== "select")) throw new Error("job_storage_invalid");
  if (intent && intent.input.job_id !== null && intent.input.job_id !== r.jobId) throw new Error("job_storage_invalid");
  let publishNext: JobPending["publishNext"] = null;
  if (r.publishNext !== null) {
    const p = jobRecord(r.publishNext, ["requestKey", "policies"]);
    if (!jobUuid(p.requestKey) || intent?.operation !== "save") throw new Error("job_storage_invalid");
    publishNext = {requestKey: p.requestKey, policies: parseShownJobPolicies(p.policies)};
  }
  const editorBinding = Object.hasOwn(r, "editorBinding") ? bindEditableDraftBinding(r.editorBinding) : undefined;
  if (editorBinding && scope !== "new") throw new Error("job_storage_invalid");
  let confirmedPublication: JobMutation | undefined;
  if (Object.hasOwn(r, "confirmedPublication")) {
    // A saved draft or current owner projection is not a publication receipt.
    if (intent?.operation !== "publish" || publishNext || r.reselectionRequired || scope !== "new") throw new Error("job_storage_invalid");
    confirmedPublication = parseJobMutation(r.confirmedPublication, intent);
  }
  return Object.freeze({version: r.version as 1 | 2 | 3, actor, scope, jobId: r.jobId as string | null, intent, publishNext,
    ...(r.reselectionRequired === true ? {reselectionRequired: true as const} : {}),
    ...(editorBinding ? {editorBinding} : {}), ...(confirmedPublication ? {confirmedPublication} : {})});
}
/** Per-tab recovery holds only this account/identity's job action. No access tokens or private chat data. */
export function browserJobPendingStore(actor: JobActor, scope: string): JobPendingStore {
  const key = `selqiro:job-action:v1:${actor.userId}:${actor.identityId}:${scope}`;
  return {read: () => {const text = sessionStorage.getItem(key); if (text === null) return null;
    if (text.length > 250000) throw new Error("job_storage_invalid"); return JSON.parse(text);},
    write: value => {const text = JSON.stringify(value); sessionStorage.setItem(key, text);
      if (sessionStorage.getItem(key) !== text) throw new Error("job_storage_unconfirmed");},
    clear: () => {sessionStorage.removeItem(key); if (sessionStorage.getItem(key) !== null) throw new Error("job_storage_unconfirmed");}};
}
