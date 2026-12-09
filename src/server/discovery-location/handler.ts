import "server-only";
import { exactLocationKeys } from "../../entities/location/model/location";
import { awaitBoundedRead } from "../../shared/async/awaitBoundedRead";
import { publicationRuntimeConfig, isHostedPublicationRuntime, type PublicationRuntimeConfig } from "../listing-publication/journey/integrationRuntime";
import { assertDisposableDatabase } from "../listing-publication/journey/localIntegration";
import type { MessageMediaFetch } from "../messaging-media/transport";
import { readResolveRequest, readSelectRequest, readSuggestRequest } from "./contract";
import { DiscoveryLocationError, discoveryLocationFail } from "./errors";
import { createDiscoveryLocationService } from "./service";

const HEADERS = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin", "Content-Type": "application/json; charset=utf-8"};
function reply(value: unknown, status = 200, retryAfterSeconds?: number): Response {
  const body = JSON.stringify(value);
  if (Buffer.byteLength(body, "utf8") > 262144) return discoveryLocationFail("unavailable");
  const retry: Record<string, string> = Number.isSafeInteger(retryAfterSeconds) && Number(retryAfterSeconds) >= 1 && Number(retryAfterSeconds) <= 86400
    ? {"Retry-After": String(retryAfterSeconds)} : {};
  return new Response(body, {status, headers: {...HEADERS, ...retry}});
}
export const discoveryLocationUnavailableResponse = () => reply({error: "unavailable"}, 503);

async function readBody(request: Request, signal: AbortSignal): Promise<unknown> {
  const maximum = 32768;
  if (signal.aborted) return discoveryLocationFail("unavailable");
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json"
    || request.headers.has("content-encoding")) return discoveryLocationFail("invalid");
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maximum)) return discoveryLocationFail("invalid");
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  const cancel = () => {void reader.cancel().catch(() => {});};
  signal.addEventListener("abort", cancel, {once: true});
  let length = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (signal.aborted) return discoveryLocationFail("unavailable");
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maximum) return discoveryLocationFail("invalid");
      chunks.push(part.value.slice());
    }
    if (declared !== null && Number(declared) !== length) return discoveryLocationFail("invalid");
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
    return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
  } catch (error) {
    if (error instanceof DiscoveryLocationError) throw error;
    return discoveryLocationFail("invalid");
  } finally {signal.removeEventListener("abort", cancel); cancel();}
}
async function assertEnvironment(config: PublicationRuntimeConfig, signal: AbortSignal, fetcher: MessageMediaFetch) {
  if (!isHostedPublicationRuntime(config)) await assertDisposableDatabase(config, signal, fetcher);
}
type Options = {fetcher?: MessageMediaFetch; service?: ReturnType<typeof createDiscoveryLocationService>;
  environmentGuard?: typeof assertEnvironment; deadlineMs?: number};

export function createDiscoveryLocationHandler(config: PublicationRuntimeConfig, apiKey: string | null, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createDiscoveryLocationService(config, apiKey, {fetcher});
  const guard = options.environmentGuard ?? assertEnvironment, deadlineMs = options.deadlineMs ?? 25000;
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs < 1 || deadlineMs > 25000) return discoveryLocationFail("unavailable");
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST" && request.method !== "GET") return reply({error: "invalid"}, 405);
    const origin = request.headers.get("origin");
    if (request.headers.get("host") !== new URL(config.appOrigin).host
      || (request.method === "POST" ? origin !== config.appOrigin : origin !== null && origin !== config.appOrigin)) return reply({error: "forbidden"}, 403);
    try {
      const url = new URL(request.url);
      if (url.search.length > 256) return discoveryLocationFail("invalid");
      const result = await awaitBoundedRead(async signal => {
        if (request.method === "GET") {
          const entries = Array.from(url.searchParams.entries());
          if (entries.length !== 2 || url.searchParams.getAll("center").length !== 1 || url.searchParams.getAll("country").length !== 1)
            return discoveryLocationFail("invalid");
          const input = readResolveRequest({center_id: url.searchParams.get("center"), country_code: url.searchParams.get("country")});
          await guard(config, signal, fetcher);
          if (signal.aborted) return discoveryLocationFail("unavailable");
          return service.resolve(input, signal);
        }
        if (url.searchParams.size !== 0) return discoveryLocationFail("invalid");
        const value = await readBody(request, signal);
        const action = value !== null && typeof value === "object" && !Array.isArray(value) ? (value as {action?: unknown}).action : null;
        const input = action === "suggest" ? readSuggestRequest(value) : action === "select" ? readSelectRequest(value) : discoveryLocationFail("invalid");
        await guard(config, signal, fetcher);
        if (signal.aborted) return discoveryLocationFail("unavailable");
        // No auth/session request: both actions are deliberately available to
        // visitors, within the distributed admission and provider budgets.
        return input.action === "suggest" ? service.suggest(input, signal) : service.select(input, signal);
      }, request.signal, deadlineMs, {
        timeout: () => new DiscoveryLocationError("unavailable"), aborted: () => new DiscoveryLocationError("unavailable"),
      });
      if (!exactLocationKeys(result, request.method === "GET" || "center" in result ? ["center"] : ["suggestions"])) return discoveryLocationFail("unavailable");
      return reply(result);
    } catch (error) {
      const failure = error instanceof DiscoveryLocationError ? error : new DiscoveryLocationError("unavailable");
      const status = failure.code === "invalid" || failure.code === "selectionExpired" ? 400 : failure.code === "forbidden" ? 403
        : failure.code === "not_found" ? 404 : failure.code === "rateLimited" ? 429 : 503;
      return reply({error: failure.code}, status, failure.code === "rateLimited" ? failure.retryAfterSeconds ?? 60 : undefined);
    }
  };
}
export function discoveryLocationHandler() {
  try {
    const config = publicationRuntimeConfig();
    return config ? createDiscoveryLocationHandler(config, process.env.GEOAPIFY_API_KEY ?? null) : null;
  } catch {return null;}
}
