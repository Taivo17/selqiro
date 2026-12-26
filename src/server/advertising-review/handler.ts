import "server-only";
import {adminReviewDetail} from "../../entities/advertising-review/model/content";
import {copyAdReviewRead, copyAdReviewSubmit, copyAdReviewList, copyAdReviewDetail, copyAdReviewDecision,
  copyAdReviewPhoto} from "../../entities/advertising-review/model/protocol";
import {publicationRuntimeConfig, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {AD_DRAFT_HEADERS, adDraftJson, adDraftHttpError, adDraftJsonBody,
  assertAdDraftEnvironment, withinAdDraftRequest} from "../advertising-drafts/http";
import {activeAdDraft} from "../advertising-drafts/transport";
import type {MessageMediaFetch} from "../messaging-media/transport";
import {createAdReviewService} from "./service";
import {createAdReviewAiService} from "../advertising-review-ai/service";
import {adReviewAiConfig} from "../advertising-review-ai/config";
import {createAdReviewAutomatic, type AdReviewAfter, type AdReviewSubmitted} from "../advertising-review-ai/automatic";
import type {AdReviewSubmit} from "../../entities/advertising-review/model/protocol";
import {adLinkSafetyConfig} from "../advertising-link-safety/config";
import {createAdLinkSafetyService} from "../advertising-link-safety/service";
import {createAdLinkSafetyAutomatic} from "../advertising-link-safety/automatic";

const commands = {"owner-read": copyAdReviewRead, submit: copyAdReviewSubmit, "admin-list": copyAdReviewList,
  "admin-detail": copyAdReviewDetail, "admin-decide": copyAdReviewDecision, "admin-photo": copyAdReviewPhoto};
type Options = Readonly<{fetcher?: MessageMediaFetch; service?: ReturnType<typeof createAdReviewService>;
  environmentGuard?: typeof assertAdDraftEnvironment; deadlineMs?: number; onSubmitted?: AdReviewSubmitted}>;
export function createAdReviewHandler(config: PublicationRuntimeConfig, options: Options = {}) {
  const fetcher = options.fetcher ?? fetch, service = options.service ?? createAdReviewService(config, {fetcher});
  const guard = options.environmentGuard ?? assertAdDraftEnvironment;
  return async (request: Request, action: string): Promise<Response> => {
    const requestStartedAt = Date.now();
    if (!Object.hasOwn(commands, action)) return adDraftJson({error: "not_found"}, 404);
    if (request.method !== "POST") return adDraftJson({error: "method"}, 405);
    if (request.headers.get("origin") !== config.appOrigin || request.headers.get("host") !== new URL(config.appOrigin).host)
      return adDraftJson({error: "origin"}, 403);
    const authorization = request.headers.get("authorization") ?? "";
    if (!/^Bearer [A-Za-z0-9._-]{1,8192}$/.test(authorization)) return adDraftJson({error: "unauthorized"}, 401);
    try {
      const result = await withinAdDraftRequest(request, options.deadlineMs ?? 55000, async signal => {
        const command = commands[action as keyof typeof commands](await adDraftJsonBody(request, 16384, signal));
        await guard(config, signal, fetcher); activeAdDraft(signal);
        const token = authorization.slice(7);
        switch (action) {
          case "owner-read": return service.ownerRead(token, command, signal);
          case "submit": {
            const submitted = await service.submit(token, command, signal);
            if (options.onSubmitted) await options.onSubmitted(token, command as AdReviewSubmit, submitted, signal, requestStartedAt);
            return submitted;
          }
          case "admin-list": return service.adminList(token, command, signal);
          case "admin-detail": return adminReviewDetail(await service.adminDetail(token, command, signal));
          case "admin-decide": return service.adminDecide(token, command, signal);
          default: return service.adminPhoto(token, command, signal);
        }
      });
      return action === "admin-photo" ? new Response(result as Uint8Array<ArrayBuffer>, {headers: {
        ...AD_DRAFT_HEADERS, "Content-Type": "image/webp", "Content-Length": String((result as Uint8Array).byteLength)}}) : adDraftJson(result);
    } catch (error) {return adDraftHttpError(error);}
  };
}
export function publicationAdReviewHandler(schedule?: AdReviewAfter) {
  const config = publicationRuntimeConfig();
  if (!config) return null;
  const ai = adReviewAiConfig(), linkConfig = adLinkSafetyConfig();
  const tasks: AdReviewSubmitted[] = [];
  if (schedule && ai) tasks.push(createAdReviewAutomatic(createAdReviewAiService(config, {aiConfig: ai}), schedule));
  if (schedule && linkConfig) tasks.push(createAdLinkSafetyAutomatic(createAdLinkSafetyService(config, {linkConfig}), schedule));
  const onSubmitted: AdReviewSubmitted | undefined = tasks.length ? async (...args) => {
    // These are independent, bounded reservations after a successful submit.
    // Failure in either helper must not turn a committed submission into a retry.
    await Promise.allSettled(tasks.map(task => task(...args)));
  } : undefined;
  return createAdReviewHandler(config, {onSubmitted});
}
