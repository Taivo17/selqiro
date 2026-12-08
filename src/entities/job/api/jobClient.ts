import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { jobRecord,jobRevision,jobUuid } from "../model/jobContent";
import { parseJobIntent } from "../model/jobIntent";
import { parseJobCategories, parseJobCursor, parseJobMutation, parseJobPage, parseJobPolicies, parseJobReceipt, parseOwnerJob, parsePublicJob } from "../model/jobParsers";
import { JobError, type JobActor, type JobIntent, type JobSearch, type OwnerJobCursor, type OwnerJobPage, type PublicJobCursor, type PublicJobPage, type ProfileJobPage } from "../model/types";
import { hasJobLocation, parseJobLocationReceipt, parseOwnerJobWithLocation } from "../model/jobLocation";
import { writeJobWithLocation } from "./jobLocationClient";
import { waitForReadRetry } from "../../../shared/async/waitForReadRetry";
import { awaitBoundedRead } from "../../../shared/async/awaitBoundedRead";
import { JobReadError, jobReadCode, type JobReadCode } from "../model/jobReadFailure";

function failure(error: unknown): JobError {
  const detail = error as {code?: string;message?: string} | null, code = detail?.code;
  // Only these exact server tags change the guidance. Raw error/SQL text is never displayed.
  if (code === "22023" && detail?.message === "job_renewal_required") return new JobError("renewal");
  if (code === "55000" && detail?.message === "job_public_profile_required") return new JobError("profile");
  return new JobError(code === "42501" ? "forbidden" : code === "40001" ? "conflict" : code === "22023" || code === "23514" ? "invalid" : code === "55000" ? "policy" : "unknown");
}
class RetryableOwnerJobReadError extends JobReadError {
  constructor(code: JobReadCode = "timeout", status?: number) {super("unknown", code, status);}
}
export function isRetryableOwnerJobReadError(error: unknown): boolean {
  return error instanceof RetryableOwnerJobReadError;
}
function temporaryReadFailure(error: unknown, status: number): boolean {
  const detail = error as {code?: string;name?: string;message?: string} | null;
  // The owner read can briefly wait behind an active-identity/account row lock.
  if (detail?.code === "55P03") return true;
  // Do not reinterpret a database/auth contract error as a transport failure.
  if (detail?.code || detail?.name === "AbortError" || detail?.message?.startsWith("AbortError:")) return false;
  if ([408,429,502,503,504].includes(status)) return true;
  // PostgREST wraps a failed fetch with status 0 and the original error name.
  // JSON parsing, manual cancellation and other unknown failures stay terminal.
  return status === 0 && /^(?:TypeError|NetworkError|FetchError):/.test(detail?.message ?? "");
}
function abortedRequest(error: unknown, status?: number): boolean {
  const detail = error as {code?: string | number;name?: string;message?: string} | null;
  if (detail?.code && detail.code !== "ABORT_ERR" && detail.code !== 20) return false;
  return detail?.name === "AbortError" || detail?.code === "ABORT_ERR"
    || status === 0 && !!detail?.message?.startsWith("AbortError:");
}
async function rpcAttempt(name: string, args: object, signal: AbortSignal, ownerRead?: (value: unknown) => unknown): Promise<unknown> {
  if (signal.aborted) throw new JobError("forbidden");
  let timedOut = false;
  const controller = new AbortController(), abort = () => controller.abort();
  const timer = setTimeout(() => {timedOut = true; abort();},20000);
  signal.addEventListener("abort", abort, {once: true});
  try {
    const {data, error, status} = await supabaseBrowserClient.rpc(name, args).abortSignal(controller.signal);
    if (error) {
      if (ownerRead && !signal.aborted && (temporaryReadFailure(error,status) || timedOut && abortedRequest(error,status))) throw new RetryableOwnerJobReadError(timedOut ? "timeout" : jobReadCode(error, status), status);
      const mapped = failure(error);
      throw ownerRead ? new JobReadError(mapped.kind, jobReadCode(error, status), status) : mapped;
    }
    if (signal.aborted) throw new JobError("unknown");
    // Validate even a late owner response: malformed data must never be retried.
    let result: unknown;
    try {result = ownerRead ? ownerRead(data) : data;}
    catch (error) {if (ownerRead) throw new JobReadError("unknown", "invalid_response", status); throw error;}
    if (controller.signal.aborted) {
      if (ownerRead && timedOut) throw new RetryableOwnerJobReadError();
      throw new JobError("unknown");
    }
    return result;
  } catch (error) {
    // Only an actual internal abort is recoverable here. Authoritative errors,
    // malformed responses and external page/actor cancellation keep priority.
    if (!(error instanceof JobError) && ownerRead && timedOut && !signal.aborted && abortedRequest(error)) throw new RetryableOwnerJobReadError();
    if (error instanceof JobError) throw error;
    const mapped = failure(error);
    throw ownerRead ? new JobReadError(mapped.kind, jobReadCode(error), undefined) : mapped;
  }
  finally {clearTimeout(timer); signal.removeEventListener("abort", abort);}
}
/** Abort alone cannot settle a transport which ignores its signal. Bound the
 * local wait without retrying a command or claiming that SQL was rolled back.
 * Read parsers retain their existing grace for definitive late error replies;
 * editorRead still bounds its entire two-attempt initialization separately. */
async function rpc(name: string, args: object, signal: AbortSignal, ownerRead?: (value: unknown) => unknown): Promise<unknown> {
  if (signal.aborted) throw ownerRead ? new JobReadError("forbidden", "cancelled") : new JobError("forbidden");
  return awaitBoundedRead(boundedSignal => rpcAttempt(name, args, boundedSignal, ownerRead), signal, ownerRead ? 40350 : 20000,
    {timeout: () => ownerRead ? new JobReadError("unknown", "timeout") : new JobError("unknown"),
      aborted: () => ownerRead ? new JobReadError("forbidden", "cancelled") : new JobError("unknown")});
}
const actorArgs = (actor: JobActor) => {
  if (!jobUuid(actor.userId) || !jobUuid(actor.identityId)) throw new JobError("forbidden");
  return {p_expected_user_id: actor.userId, p_expected_identity_id: actor.identityId};
};
/** Editor initialization has the same transient read boundary as My Jobs. Both
 * attempts retain one actor and validate the envelope before accepting it. */
async function editorRead<T>(name: string, args: object, signal: AbortSignal, parse: (value: unknown) => T): Promise<T> {
  // Two existing 20 s read attempts plus their 350 ms gap. This outer bound
  // also settles when an SDK/transport ignores abort; expiry never retries.
  return awaitBoundedRead(async boundedSignal => {
    const read = () => rpc(name, args, boundedSignal, parse) as Promise<T>;
    try {return await read();}
    catch (error) {
      if (boundedSignal.aborted || !isRetryableOwnerJobReadError(error)) throw error;
      await waitForReadRetry(boundedSignal);
      return read();
    }
  }, signal, 40350, {timeout: () => new JobReadError("unknown", "timeout"),
    aborted: () => new JobReadError("forbidden", "cancelled")});
}
export async function getJobCategories(signal: AbortSignal) {
  return editorRead("get_job_categories_v1", {}, signal, parseJobCategories);
}
export async function getJobPolicies(actor: JobActor, signal: AbortSignal) {
  return editorRead("get_my_job_policies_v1", actorArgs(actor), signal, value => parseJobPolicies(value, actor));
}
export async function getOwnerJob(actor: JobActor, jobId: string, signal: AbortSignal) {
  if (!jobUuid(jobId)) throw new JobError("invalid");
  return parseOwnerJob(await rpc("get_my_job_v1", {...actorArgs(actor), p_job_id: jobId}, signal), actor, jobId);
}
export async function getOwnerJobWithLocation(actor: JobActor, jobId: string, signal: AbortSignal) {
  if (!jobUuid(jobId)) throw new JobError("invalid");
  return editorRead("get_my_job_with_location_v2", {...actorArgs(actor), p_job_id: jobId}, signal,
    value => parseOwnerJobWithLocation(value, actor, jobId));
}
export async function getOwnerJobs(actor: JobActor, cursor: OwnerJobCursor | null, signal: AbortSignal, limit = 24): Promise<OwnerJobPage> {
  parseJobCursor(cursor, true);
  return await rpc("get_my_jobs_v1", {...actorArgs(actor), p_result_limit: limit, p_cursor: cursor}, signal,
    value => parseJobPage(value,limit,{kind: "owner",actor},cursor) as OwnerJobPage) as OwnerJobPage;
}
export async function getPublicJob(jobId: string, signal: AbortSignal) {
  if (!jobUuid(jobId)) return null;
  const value = await rpc("get_public_job_v1", {p_job_id: jobId}, signal);
  return value === null ? null : parsePublicJob(value, jobId);
}
export async function searchPublicJobs(input: JobSearch, cursor: PublicJobCursor | null, signal: AbortSignal, limit = 24): Promise<PublicJobPage> {
  parseJobCursor(cursor);
  return parseJobPage(await rpc("search_public_jobs_v1", {p_query: input.query, p_category: input.category, p_country_code: input.countryCode,
    p_city: input.city, p_workplace_type: input.workplaceType, p_employment_type: input.employmentType, p_working_time: input.workingTime,
    p_result_limit: limit, p_cursor: cursor}, signal), limit, {kind: "search"}, cursor) as PublicJobPage;
}
export async function getProfileJobs(slug: string, identityId: string, cursor: PublicJobCursor | null, signal: AbortSignal, limit = 24): Promise<ProfileJobPage> {
  if (!slug || !jobUuid(identityId)) throw new JobError("invalid");
  parseJobCursor(cursor);
  return parseJobPage(await rpc("get_public_profile_jobs_v1", {p_seller_slug: slug, p_result_limit: limit, p_cursor: cursor}, signal), limit, {kind: "profile", slug, identityId}, cursor) as ProfileJobPage;
}
/** Each write is one dispatch. A lost response is resolved by the separate read-only receipt call. */
export async function writeJob(value: JobIntent, signal: AbortSignal, token: string | null = null) {
  const intent = parseJobIntent(value, value.actor), base = {...actorArgs(intent.actor), p_request_key: intent.requestKey};
  if (hasJobLocation(intent)) return writeJobWithLocation(intent, signal, token);
  const names = {save: "save_my_job_v1", publish: "publish_my_job_v1", status: "set_my_job_status_v1", renew: "renew_my_job_activity_v1"};
  const args = Object.fromEntries(Object.entries(intent.input).map(([key, field]) => ["p_" + key, field]));
  return parseJobMutation(await rpc(names[intent.operation], {...base, ...args}, signal), intent);
}
export async function readJobReceipt(value: JobIntent, signal: AbortSignal) {
  const intent = parseJobIntent(value, value.actor);
  const valueRead = await rpc("get_my_job_request_v1", {...actorArgs(intent.actor), p_request_key: intent.requestKey}, signal);
  return hasJobLocation(intent) ? parseJobLocationReceipt(valueRead, intent) : parseJobReceipt(valueRead, intent);
}
export const jobClient = {write: writeJob, receipt: readJobReceipt, owner: getOwnerJob, ownerLocation: getOwnerJobWithLocation};
export type JobContactCommand = Readonly<{actor: JobActor;requestKey: string;jobId: string}>;
export async function contactJob(command: JobContactCommand,signal: AbortSignal): Promise<string> {
  if (!jobUuid(command.requestKey) || !jobUuid(command.jobId)) throw new JobError("invalid");
  const result = jobRecord(await rpc("contact_my_job_provider_v1",{...actorArgs(command.actor),p_request_key: command.requestKey,p_job_id: command.jobId},signal),
    ["schema_version","actor_user_id","identity_id","request_key","job_id","conversation_id","replayed"]);
  if (result.schema_version !== 1 || result.actor_user_id !== command.actor.userId || result.identity_id !== command.actor.identityId
    || result.request_key !== command.requestKey || result.job_id !== command.jobId || !jobRevision(result.conversation_id) || typeof result.replayed !== "boolean") throw new JobError("unknown");
  return result.conversation_id;
}
