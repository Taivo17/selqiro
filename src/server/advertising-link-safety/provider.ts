import "server-only";
import {normalizeAdvertisingDestination} from "../../entities/advertising-draft/model/destination";
import {AD_LINK_SAFETY_NO_MATCH_TTL_MS, AD_LINK_SAFETY_THREAT_TYPES, parseAdLinkSafetyResult,
  type AdLinkSafetyResult} from "../../entities/advertising-link-safety/model/protocol";
import type {AdLinkSafetyConfig} from "./config";

const endpoint = "https://webrisk.googleapis.com/v1/uris:search";
const maximumBodyBytes = 64 * 1024;
const minimumRetryMs = 60000, maximumRetryMs = 3600000;
type ErrorCode = "provider_failed" | "invalid_result" | "timeout";
export type AdLinkSafetyProvider = Readonly<{
  lookup(url: string, signal?: AbortSignal): Promise<AdLinkSafetyResult>;
}>;

export class AdLinkSafetyProviderError extends Error {
  readonly retryAfterMs: number;
  constructor(readonly code: ErrorCode, readonly uncertain = true, retryAfterMs = minimumRetryMs) {
    super(code); this.name = "AdLinkSafetyProviderError";
    this.retryAfterMs = Number.isFinite(retryAfterMs)
      ? Math.min(maximumRetryMs, Math.max(minimumRetryMs, Math.ceil(retryAfterMs))) : minimumRetryMs;
  }
}

function retryDelay(value: string | null, now: number): number {
  if (!value) return minimumRetryMs;
  if (/^\d+$/.test(value)) {
    const seconds = Number(value);
    return Number.isFinite(seconds) ? Math.min(seconds * 1000, maximumRetryMs) : maximumRetryMs;
  }
  const date = Date.parse(value);
  return Number.isFinite(date) ? date - now : minimumRetryMs;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** The provider emits UTC RFC3339 timestamps. Sub-millisecond precision is
 * rounded down so a cached warning never outlives the provider's expiry. */
function expiry(value: unknown): number {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value))
    throw new AdLinkSafetyProviderError("invalid_result");
  const timestamp = Date.parse(value);
  if (!Number.isSafeInteger(timestamp) || new Date(timestamp).toISOString().slice(0, 19) !== value.slice(0, 19))
    throw new AdLinkSafetyProviderError("invalid_result");
  return timestamp;
}

function resultFromBody(text: string, checkedAt: number): AdLinkSafetyResult {
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new AdLinkSafetyProviderError("invalid_result"); }
  if (!record(value)) throw new AdLinkSafetyProviderError("invalid_result");
  let result: unknown;
  if (Object.keys(value).length === 0) {
    // This is a Selqiro freshness policy. Google does not return a no-match TTL.
    result = {verdict: "no_known_threats", threatTypes: [], checkedAt, expiresAt: checkedAt + AD_LINK_SAFETY_NO_MATCH_TTL_MS};
  } else {
    const threat = value.threat;
    if (Object.keys(value).length !== 1 || !record(threat) || Object.keys(threat).length !== 2
      || !Object.hasOwn(threat, "threatTypes") || !Object.hasOwn(threat, "expireTime"))
      throw new AdLinkSafetyProviderError("invalid_result");
    result = {verdict: "threat_detected", threatTypes: threat.threatTypes, checkedAt, expiresAt: expiry(threat.expireTime)};
  }
  try { return parseAdLinkSafetyResult(result); } catch { throw new AdLinkSafetyProviderError("invalid_result"); }
}

function release(reader: ReadableStreamDefaultReader<Uint8Array>): void {
  try { reader.releaseLock(); } catch { /* An outstanding read is released when cancellation settles. */ }
}

export function createAdLinkSafetyProvider(config: AdLinkSafetyConfig,
  dependencies: Readonly<{fetcher?: typeof fetch; now?: () => number}> = {}): AdLinkSafetyProvider {
  const {apiKey, timeoutMs} = config, fetcher = dependencies.fetcher ?? fetch, now = dependencies.now ?? Date.now;
  if (!/^[A-Za-z0-9_-]{16,256}$/.test(apiKey) || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 5000)
    throw new AdLinkSafetyProviderError("invalid_result", false);

  return Object.freeze({async lookup(url: string, signal?: AbortSignal): Promise<AdLinkSafetyResult> {
    const destination = normalizeAdvertisingDestination(url);
    if (!destination || url !== url.trim()) throw new AdLinkSafetyProviderError("invalid_result", false);
    // Validate with the shared normalizer, but send the exact saved spelling.
    // The durable cache and admission keys bind this same URI string.
    if (signal?.aborted) throw new AdLinkSafetyProviderError("provider_failed", false);

    const requestUrl = new URL(endpoint);
    requestUrl.searchParams.set("uri", url);
    for (const threat of AD_LINK_SAFETY_THREAT_TYPES) requestUrl.searchParams.append("threatTypes", threat);

    const controller = new AbortController(), deadline = performance.now() + timeoutMs;
    let started = false, interruption: AdLinkSafetyProviderError | null = null;
    let body: ReadableStream<Uint8Array> | null = null;
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    let rejectInterrupted: (error: AdLinkSafetyProviderError) => void = () => {};
    const interrupted = new Promise<never>((_resolve, reject) => { rejectInterrupted = reject; });
    function discardBody(): void {
      const currentReader = reader, currentBody = body;
      reader = null; body = null;
      if (currentReader) {
        // Do not wait on a remote stream's cancellation to enforce the deadline.
        try { void currentReader.cancel().catch(() => {}).finally(() => release(currentReader)); } catch { /* best effort */ }
        release(currentReader);
      } else if (currentBody) {
        try { void currentBody.cancel().catch(() => {}); } catch { /* best effort */ }
      }
    }
    function interrupt(code: ErrorCode): void {
      if (interruption) return;
      interruption = new AdLinkSafetyProviderError(code, started);
      controller.abort(); discardBody(); rejectInterrupted(interruption);
    }
    function checkDeadline(): void {
      // Repeated immediately resolved stream reads must not starve the timer.
      if (!interruption && performance.now() >= deadline) interrupt("timeout");
      if (interruption) throw interruption;
    }
    const onAbort = () => interrupt("provider_failed");
    signal?.addEventListener("abort", onAbort, {once: true});
    const timer = setTimeout(() => interrupt("timeout"), timeoutMs);
    const work = async (): Promise<AdLinkSafetyResult> => {
      if (interruption || signal?.aborted) throw interruption ?? new AdLinkSafetyProviderError("provider_failed", false);
      started = true;
      const response = await fetcher(requestUrl.href, {method: "GET", headers: {accept: "application/json", "x-goog-api-key": apiKey},
        cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal});
      body = response.body;
      if (interruption) { discardBody(); throw interruption; }
      checkDeadline();
      if (response.status !== 200)
        throw new AdLinkSafetyProviderError("provider_failed", true, retryDelay(response.headers.get("retry-after"), now()));
      if (response.redirected || response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json"
        || !body) throw new AdLinkSafetyProviderError("invalid_result");
      const length = response.headers.get("content-length");
      if (length !== null && (!/^\d+$/.test(length) || Number(length) > maximumBodyBytes))
        throw new AdLinkSafetyProviderError("invalid_result");
      const activeReader = body.getReader(); reader = activeReader;
      const chunks: Uint8Array[] = []; let size = 0;
      while (true) {
        const chunk = await activeReader.read();
        checkDeadline();
        if (chunk.done) break;
        if (!(chunk.value instanceof Uint8Array) || (size += chunk.value.byteLength) > maximumBodyBytes)
          throw new AdLinkSafetyProviderError("invalid_result");
        if (chunk.value.byteLength) chunks.push(chunk.value);
      }
      release(activeReader); reader = null; body = null;
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      let text: string;
      try { text = new TextDecoder("utf-8", {fatal: true}).decode(bytes); }
      catch { throw new AdLinkSafetyProviderError("invalid_result"); }
      return resultFromBody(text, now());
    };
    try { return await Promise.race([work(), interrupted]); }
    catch (error) {
      if (interruption) throw interruption;
      if (error instanceof AdLinkSafetyProviderError) throw error;
      // Transport failures may contain URLs or keys; never expose their text.
      throw new AdLinkSafetyProviderError("provider_failed", started);
    } finally {
      clearTimeout(timer); signal?.removeEventListener("abort", onAbort); discardBody();
    }
  }});
}
