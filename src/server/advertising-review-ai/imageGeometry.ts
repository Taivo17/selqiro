import {coverGeometry} from "../../shared/profile-media/coverFit";
import {LEGACY_AD_DRAFT_PRESENTATION, parseAdDraftPresentation} from "../../entities/advertising-draft/model/presentation";
import {adDraftFail, parseAdDraftFields, type AdDraftPhoto} from "../../entities/advertising-draft/model/protocol";
export type AdReviewAiView = Readonly<{view: "desktop" | "mobile"; width: number; height: number;
  crop: Readonly<{left: number; top: number; width: number; height: number}> | null}>;

/** Use the same non-destructive focus/zoom geometry as the preview. Extraction
 * rounds outward by at most one source pixel, then resizes the bounded crop. */
export function adReviewAiViews(fields: string, photo: Pick<AdDraftPhoto, "width" | "height">,
    mobilePhoto?: Pick<AdDraftPhoto, "width" | "height"> | null): readonly AdReviewAiView[] {
  parseAdDraftFields(fields);
  const parsed = JSON.parse(fields), presentation = parsed.version === 3 ? parseAdDraftPresentation(parsed.presentation) : LEGACY_AD_DRAFT_PRESENTATION;
  if (!presentation || [photo, mobilePhoto].some(source => source
    && ![source.width, source.height].every(n => Number.isSafeInteger(n) && n > 0 && n <= 2048))) return adDraftFail("input");
  if (presentation.format !== "banner") return Object.freeze([]);
  return Object.freeze(([{view: "desktop", width: 1600, height: 320}, {view: "mobile", width: 720, height: 360}] as const).map(view => {
    const fit = presentation[view.view], source = view.view === "mobile" ? mobilePhoto ?? photo : photo;
    if (fit.mode === "contain") return Object.freeze({...view, crop: null});
    const geometry = coverGeometry(source.width, source.height, view.width, view.height, fit);
    if (!geometry) return adDraftFail("input");
    const scale = geometry.width / source.width;
    const left = Math.max(0, Math.floor(-geometry.left / scale)), top = Math.max(0, Math.floor(-geometry.top / scale));
    const right = Math.min(source.width, Math.ceil((-geometry.left + view.width) / scale));
    const bottom = Math.min(source.height, Math.ceil((-geometry.top + view.height) / scale));
    return Object.freeze({...view, crop: Object.freeze({left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top)})});
  }));
}
