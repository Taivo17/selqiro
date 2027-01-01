import type { NextConfig } from "next";

const nativeImageFiles = [
  "./node_modules/sharp/**/*",
  "./node_modules/@img/colour/**/*",
  "./node_modules/@img/sharp-*/**/*",
  "./node_modules/detect-libc/**/*",
  "./node_modules/semver/**/*",
];

const publicationImageFiles = [
  "./src/server/listing-publication/images/sanitize.cjs",
  "./src/server/listing-publication/images/worker.cjs",
  "./src/server/listing-publication/images/image-contract.cjs",
  ...nativeImageFiles,
];

const advertisingReviewAiFiles = [
  "./src/server/advertising-review-ai/render.cjs",
  "./src/server/advertising-review-ai/render-worker.cjs",
  ...nativeImageFiles,
];

const nextConfig: NextConfig = {
  // Docker listens on 0.0.0.0; the browser uses this loopback host.
  allowedDevOrigins: ["127.0.0.1"],
  // The publication sanitizer deliberately uses native createRequire and a
  // child process, so Next cannot discover these runtime files statically.
  outputFileTracingIncludes: {
    "/api/v2/share-image/*/*": ["./src/server/sharing/fonts/Manrope_700Bold.ttf", ...nativeImageFiles],
    "/api/v2/publication/*": publicationImageFiles,
    "/api/v2/horse-publication/*": publicationImageFiles,
    "/api/v2/service-publication/*": publicationImageFiles,
    "/api/v2/announcements/*": publicationImageFiles,
    "/api/v2/advertising-drafts/*": publicationImageFiles,
    "/api/v2/advertising-review/*": advertisingReviewAiFiles,
    "/api/v2/advertising-review-ai/*": advertisingReviewAiFiles,
  },
};

export default nextConfig;
