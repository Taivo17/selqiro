import "server-only";
import { JobError } from "../../entities/job/model/types";
import { publicationRuntimeConfig, isHostedPublicationRuntime, type PublicationRuntimeConfig } from "../listing-publication/journey/integrationRuntime";
import { assertDisposableDatabase } from "../listing-publication/journey/localIntegration";
import type { MessageMediaFetch } from "../messaging-media/transport";
import { createJobLocationService, jobLocationFailure } from "./service";

const headers = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin"};
const reply = (body: unknown, status = 200) => Response.json(body, {status, headers});
async function readBody(request: Request, signal: AbortSignal): Promise<unknown> {
  const maximum = 131072, declared = request.headers.get("content-length");
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
    || declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maximum)) throw new JobError("invalid");
  const reader = request.body.getReader(), chunks: Uint8Array[] = [], abort = () => {void reader.cancel().catch(() => {});};
  signal.addEventListener("abort", abort, {once: true}); let length = 0;
  try {
    while (true) {const part = await reader.read(); if (signal.aborted) throw new JobError("unknown"); if (part.done) break;
      length += part.value.byteLength; if (length > maximum) throw new JobError("invalid"); chunks.push(part.value.slice());}
    if (declared !== null && Number(declared) !== length) throw new JobError("invalid");
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
    return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
  } catch (error) {throw error instanceof JobError ? error : new JobError("invalid");}
  finally {signal.removeEventListener("abort", abort); void reader.cancel().catch(() => {});}
}
async function assertEnvironment(config: PublicationRuntimeConfig, signal: AbortSignal, fetcher: MessageMediaFetch) {
  if (!isHostedPublicationRuntime(config)) await assertDisposableDatabase(config, signal, fetcher);
}
type Options = {fetcher?: MessageMediaFetch; service?: ReturnType<typeof createJobLocationService>;
  environmentGuard?: typeof assertEnvironment; deadlineMs?: number};
export function createJobLocationHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createJobLocationService(config, {fetcher});
  const guard = options.environmentGuard ?? assertEnvironment, deadlineMs = options.deadlineMs ?? 25000;
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs < 1 || deadlineMs > 25000) throw new JobError("unknown");
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return reply({error: "invalid"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return reply({error: "forbidden"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return reply({error: "forbidden"}, 401);
    const controller = new AbortController(); let rejectDeadline: (error: JobError) => void = () => {};
    const deadline = new Promise<never>((_, reject) => {rejectDeadline = reject;});
    const abort = () => {controller.abort(); rejectDeadline(new JobError("unknown"));};
    request.signal.addEventListener("abort", abort, {once: true}); if (request.signal.aborted) abort();
    const timer = setTimeout(abort, deadlineMs);
    try {
      const operation = async () => {
        const value = await readBody(request, controller.signal); await guard(config, controller.signal, fetcher);
        if (controller.signal.aborted) throw new JobError("unknown");
        return service.save(authorization.slice(7), value, controller.signal);
      };
      const result = await Promise.race([operation(), deadline]);
      if (controller.signal.aborted) throw new JobError("unknown");
      return reply(result);
    } catch (error) {
      const kind = jobLocationFailure(error).kind;
      return reply({error: kind}, kind === "invalid" || kind === "selectionExpired" ? 400 : kind === "forbidden" ? 403
        : kind === "conflict" ? 409 : kind === "policy" ? 422 : 503);
    } finally {clearTimeout(timer); request.signal.removeEventListener("abort", abort); controller.abort();}
  };
}
export function jobLocationHandler() {
  const config = publicationRuntimeConfig();
  return config ? createJobLocationHandler(config) : null;
}
