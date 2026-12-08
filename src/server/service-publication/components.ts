import "server-only";
import { after } from "next/server";
import { publicationRuntimeConfig } from "../listing-publication/journey/integrationRuntime";
import { createPublicationImageProcessor } from "../listing-publication/journey/components";
import { createServicePublicationRequestHandler } from "./createServicePublicationHandler";

export function servicePublicationHandler() {
  const config = publicationRuntimeConfig();
  return config ? createServicePublicationRequestHandler(config,
    createPublicationImageProcessor(config, {webFinalization: "atomic-v1", sourceClaim: "atomic-v1",
      webPartReceipt: "acknowledged-v1"}), fetch, after) : null;
}
