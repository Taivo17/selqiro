import "server-only";
import * as nodeModule from "node:module";
import path from "node:path";
import {AD_DRAFT_LIMITS, adDraftFail, type AdDraftPhoto} from "../../entities/advertising-draft/model/protocol";
import {adDraftHash} from "../advertising-drafts/imageCodec";
import {adReviewAiViews, type AdReviewAiView} from "./imageGeometry";
import type {AdReviewAiImage} from "./provider";
const createNativeRequire = Reflect.get(nodeModule, "createRequire") as typeof nodeModule.createRequire;
const nativeRequire = createNativeRequire(path.join(process.cwd(), "package.json"));

export async function renderAdReviewAiImages(bytes: Uint8Array, fields: string, photo: AdDraftPhoto,
    signal?: AbortSignal): Promise<readonly AdReviewAiImage[]> {
  if (signal?.aborted || bytes.byteLength !== photo.byteLength || bytes.byteLength > AD_DRAFT_LIMITS.webBytes
    || adDraftHash(bytes) !== photo.sha256) return adDraftFail("outcome_unknown");
  const original = Object.freeze({view: "original" as const, dataUrl: "data:image/webp;base64," + Buffer.from(bytes).toString("base64")});
  const views = adReviewAiViews(fields, photo);
  if (!views.length) return Object.freeze([original]);
  const renderer = nativeRequire("./src/server/advertising-review-ai/render.cjs") as {
    render: (source: Buffer, width: number, height: number, views: readonly AdReviewAiView[], signal?: AbortSignal) => Promise<readonly AdReviewAiImage[]>};
  try {
    const rendered = await renderer.render(Buffer.from(bytes), photo.width, photo.height, views, signal);
    if (signal?.aborted || rendered.length !== 2 || rendered[0].view !== "desktop" || rendered[1].view !== "mobile") return adDraftFail("image_rejected");
    return Object.freeze([original, ...rendered]);
  } catch {return adDraftFail("image_rejected");}
}
