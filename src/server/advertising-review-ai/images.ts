import "server-only";
import * as nodeModule from "node:module";
import path from "node:path";
import {AD_DRAFT_LIMITS, adDraftFail, type AdDraftPhoto} from "../../entities/advertising-draft/model/protocol";
import {adDraftHash} from "../advertising-drafts/imageCodec";
import {adReviewAiViews, type AdReviewAiView} from "./imageGeometry";
import type {AdReviewAiImage} from "./provider";
const createNativeRequire = Reflect.get(nodeModule, "createRequire") as typeof nodeModule.createRequire;
const nativeRequire = createNativeRequire(path.join(process.cwd(), "package.json"));
export type AdReviewAiImageSource = Readonly<{bytes: Uint8Array; photo: AdDraftPhoto}>;

type Renderer = {render: (source: Buffer, width: number, height: number, views: readonly AdReviewAiView[],
  signal?: AbortSignal) => Promise<readonly AdReviewAiImage[]>};
function verifiedOriginal(source: AdReviewAiImageSource, view: "original" | "mobile_original", signal?: AbortSignal): AdReviewAiImage {
  const {bytes, photo} = source;
  if (signal?.aborted || bytes.byteLength !== photo.byteLength || bytes.byteLength > AD_DRAFT_LIMITS.webBytes
    || adDraftHash(bytes) !== photo.sha256) return adDraftFail("outcome_unknown");
  return Object.freeze({view, dataUrl: "data:image/webp;base64," + Buffer.from(bytes).toString("base64")});
}

/** A selected phone image is explicit: a missing/unverified source cannot fall
 * back to the main image. Shared-image banners still render in one worker. */
export async function renderAdReviewAiImages(bytes: Uint8Array, fields: string, photo: AdDraftPhoto,
    signal?: AbortSignal, mobile?: AdReviewAiImageSource | null): Promise<readonly AdReviewAiImage[]> {
  const main = {bytes, photo};
  if (mobile && mobile.photo.id === photo.id) return adDraftFail("input");
  const originals = [verifiedOriginal(main, "original", signal),
    ...(mobile ? [verifiedOriginal(mobile, "mobile_original", signal)] : [])];
  const views = adReviewAiViews(fields, photo, mobile?.photo);
  if (!views.length) return Object.freeze(originals);
  const renderer = nativeRequire("./src/server/advertising-review-ai/render.cjs") as Renderer;
  // Two sources share one six-second rendering budget. Workers remain isolated
  // and sequential; a second source does not double the automatic-job deadline.
  const deadline = AbortSignal.timeout(6000), workSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    const render = (source: AdReviewAiImageSource, selected: readonly AdReviewAiView[]) =>
      renderer.render(Buffer.from(source.bytes), source.photo.width, source.photo.height, selected, workSignal);
    const rendered = mobile
      ? [...await render(main, [views[0]]), ...await render(mobile, [views[1]])]
      : await render(main, views);
    if (workSignal.aborted || rendered.length !== 2 || rendered[0].view !== "desktop" || rendered[1].view !== "mobile")
      return adDraftFail("image_rejected");
    return Object.freeze([...originals, ...rendered]);
  } catch {return adDraftFail("image_rejected");}
}
