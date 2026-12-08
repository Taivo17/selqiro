import "server-only";
import { after } from "next/server";
import { isHostedPublicationRuntime, publicationRuntimeConfig } from "../listing-publication/journey/integrationRuntime";
import { createPublicationImageProcessor } from "../listing-publication/journey/components";
import { createHorsePublicationRequestHandler } from "./createHorsePublicationHandler";

export function horsePublicationHandler() {
  const config = publicationRuntimeConfig();
  return config ? createHorsePublicationRequestHandler(config, createPublicationImageProcessor(config,
    isHostedPublicationRuntime(config) ? {
      webFinalization: "atomic-v1", sourceClaim: "atomic-v1", webPartReceipt: "acknowledged-v1",
    } : undefined), fetch, after) : null;
}
