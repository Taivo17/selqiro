import "server-only";
import * as nodeModule from "node:module";
import path from "node:path";
import { after } from "next/server";
import { localIntegrationConfig } from "./localIntegration";
import { publicationRuntimeConfig, isHostedPublicationRuntime, type PublicationRuntimeConfig } from "./integrationRuntime";
import { createJourneyRequestHandler } from "./createJourneyHandler";
import { createMultipartPublicationImages, createHostedMultipartPublicationImages,
  type MultipartSettlementCommand, type MultipartImageOptions } from "../multipart/multipartPublicationImages";
import { copyWebCommand } from "../web/webImageContract";
import { createSettleHostedCleanupOne } from "../final/settleHostedSourceOne";
import type { sanitizeListingImage as Sanitize } from "../images/sanitize.cjs";
import type { MultipartPublicationImages } from "./journeyTypes";

function nativeMultipartImages(c: PublicationRuntimeConfig, options?: MultipartImageOptions) {
  // Run the reviewed native worker as a real isolated child, with its original byte
  // protocol. Do not bundle it into the route or replace native decoding with a mock.
  // Resolve Node's own loader at runtime. A direct createRequire(cwd) call is
  // statically rewritten by the route bundler, losing this native file boundary.
  const createNativeRequire = Reflect.get(nodeModule, "createRequire") as typeof nodeModule.createRequire;
  const nativeRequire = createNativeRequire(path.join(process.cwd(), "package.json"));
  const {sanitizeListingImage} = nativeRequire("./src/server/listing-publication/images/sanitize.cjs") as {sanitizeListingImage: typeof Sanitize};
  return isHostedPublicationRuntime(c)
    ? createHostedMultipartPublicationImages(c, sanitizeListingImage, fetch, options)
    : createMultipartPublicationImages({...c, integrationScope: "disposable-v2"}, sanitizeListingImage, fetch, options);
}

/** Shared native implementation, with no domain publication or deletion authority.
 * Each domain authorizes its immutable attempt before reaching this processor. */
export function createPublicationImageProcessor(c: PublicationRuntimeConfig, options?: MultipartImageOptions): Pick<MultipartPublicationImages, "prepare" | "verify"> {
  const images = nativeMultipartImages(c, options);
  return {
    prepare: (token, input, signal, timing) => images.prepare(token, copyWebCommand(input), signal, timing),
    verify: (token, input, signal, timing) => images.verify(token, copyWebCommand(input), signal, timing),
  };
}

function journeyHandler(c: PublicationRuntimeConfig, options?: MultipartImageOptions) {
  const images = nativeMultipartImages(c, options);
  const settle = isHostedPublicationRuntime(c) ? createSettleHostedCleanupOne(c) : images.settle;
  return createJourneyRequestHandler(c, {
    prepare: (token, input, signal, timing) => images.prepare(token, copyWebCommand(input), signal, timing),
    verify: (token, input, signal, timing) => images.verify(token, copyWebCommand(input), signal, timing),
    settle: (token, input, signal) => settle(token, input as MultipartSettlementCommand, signal),
  }, fetch, after);
}

export function localJourneyHandler() {
  const c = localIntegrationConfig();
  return c ? journeyHandler(c) : null;
}

export function publicationJourneyHandler() {
  const c = publicationRuntimeConfig();
  // The hosted ordinary route uses the already installed, reviewed capabilities.
  // Local fixtures and the shared factory's other domain callers keep defaults.
  return c ? journeyHandler(c, isHostedPublicationRuntime(c) ? {
    webFinalization: "atomic-v1", sourceClaim: "atomic-v1", webPartReceipt: "acknowledged-v1",
  } : undefined) : null;
}
