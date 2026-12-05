import { isUploadUuid } from "../../../entities/listing/model/privatePublicationUpload";
import type { UploadFetch } from "../../../entities/listing/api/privateUploadHttp";
import { publicationRuntimeConfig, assertPublicationReadEnvironment, isHostedPublicationRuntime } from "../journey/integrationRuntime";
import { publicReadContractDiagnostic } from "../journey/hostedPreviewReadiness";
import { createManagedMediaHandler, type ManagedMediaKind, type ListingMediaFailure } from "./serveListingMedia";
import { parsePublicMediaVariant } from "../web/fixedMediaVariant";

type PublicMediaDiagnostic = Readonly<{ kind: ManagedMediaKind; stage: ListingMediaFailure["stage"] | "environment";
  status: number; elapsedMs?: number; databaseCode?: string; transportCode?: ListingMediaFailure["transportCode"] }>;

/** Shared public adapter. Diagnostic output is deliberately finite: no request
 * URLs, identifiers, private paths, credentials, error messages or image bytes. */
export async function publicMediaRoute(kind: ManagedMediaKind, request: Request,
    context: { params: Promise<{ attemptId: string; ordinal: string }> }, fetcher: UploadFetch = fetch,
    log: (event: PublicMediaDiagnostic) => void = event => console.warn("selqiro.public_image", event)) {
  const started = performance.now();
  let readinessMs = 0;
  const elapsed = () => Math.min(120_000, Math.max(0, Math.round(performance.now() - started)));
  const finish = (response: Response) => {
    const previous = response.headers.get("Server-Timing");
    response.headers.set("Server-Timing", [previous, `readiness;dur=${readinessMs}`, `request;dur=${elapsed()}`].filter(Boolean).join(", "));
    return response;
  };
  const error = (status: number, stage?: "environment") => finish(new Response(null, { status, headers: {
    "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff",
    ...(stage ? { "X-Selqiro-Media-Stage": stage } : {}),
  } }));
  const report = (event: PublicMediaDiagnostic) => {
    if (request.signal.aborted) return;
    try { log(event); } catch { /* Logging cannot change eligibility or the response. */ }
  };
  const params = await context.params;
  if (typeof params.attemptId !== "string" || params.attemptId.length !== 36 || !isUploadUuid(params.attemptId)
      || typeof params.ordinal !== "string" || params.ordinal.length !== 1 || !/^\d$/.test(params.ordinal)) return error(404);
  const variant = parsePublicMediaVariant(request.url);
  if (variant === null) return error(400);
  const config = publicationRuntimeConfig();
  if (!config) return error(404);
  if (isHostedPublicationRuntime(config) && request.headers.get("host") !== new URL(config.appOrigin).host) return error(403);
  try {
    const begin = performance.now();
    try { await assertPublicationReadEnvironment(config, request.signal, fetcher); }
    finally { readinessMs = Math.min(120_000, Math.max(0, Math.round(performance.now() - begin))); }
    const response = await createManagedMediaHandler(kind, config, fetcher, undefined, failure => {
      // Missing/currently unavailable images are ordinary 404s, not server faults.
      if (failure.stage !== "binding_absent" && failure.stage !== "recheck_absent") report({ kind, ...failure });
    }, { variant })(params.attemptId, params.ordinal, request.signal);
    // Only the anonymous public adapter may share a verified image. The origin
    // handler still rechecks bindings; owner/error responses remain private.
    // Vercel keeps a successful image for at most five fresh minutes, without
    // stale serving. Browsers must revalidate before reusing a stored response.
    if (response.status === 200 && response.headers.get("Content-Type") === "image/webp"
        && !response.headers.has("Set-Cookie")) {
      response.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      response.headers.set("Vercel-CDN-Cache-Control", "public, max-age=300, must-revalidate");
    }
    return finish(response);
  } catch (failure) {
    report({ kind, stage: "environment", status: 503, elapsedMs: elapsed(), ...publicReadContractDiagnostic(failure) });
    return error(503, "environment");
  }
}
