"use client";

import {useEffect, useId, useRef, useState, type PointerEvent} from "react";
import {clampAdDraftImageFit, DEFAULT_AD_DRAFT_IMAGE_FIT, type AdDraftImageFit, type AdDraftPresentation} from "../../../entities/advertising-draft/model/presentation";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {dragCoverFit} from "../../../shared/profile-media/coverFit";
import {ADVERTISING_CARD_RATIOS} from "../model/imageFrame";
import AdvertisingFittedImage from "./AdvertisingFittedImage";
import {advertisingDraftMessages} from "../model/messages";
import AdvertisingBannerImage, {type AdvertisingImageDimensions, type AdvertisingPreviewLayout} from "./AdvertisingBannerImage";

type Props = Readonly<{
  imageUrl: string; value: AdDraftImageFit; layout: AdvertisingPreviewLayout; format?: AdDraftPresentation["format"]; disabled: boolean;
  onChange: (value: AdDraftImageFit) => void; onApply: () => void; onCancel: () => void;
}>;
type Drag = Readonly<{pointerId: number; x: number; y: number; width: number; height: number;
  fit: AdDraftImageFit; image: AdvertisingImageDimensions}>;
const button = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

/** Local, reversible fitting. Apply returns one display layout; it does not save,
 * recrop the image, navigate to the advertiser, or publish anything. */
export default function AdvertisingImageFitEditor({imageUrl, value, layout, format = "banner", disabled, onChange, onApply, onCancel}: Props) {
  const {t} = useV2Translation(advertisingDraftMessages), id = useId();
  const frame = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null), drag = useRef<Drag | null>(null);
  const [dimensions, setDimensions] = useState<AdvertisingImageDimensions | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const banner = format === "banner", cover = value.mode === "cover", interactive = !disabled && cover && !!dimensions;
  useEffect(() => {heading.current?.focus({preventScroll: true});}, []);
  const stopDrag = () => {
    const active = drag.current; drag.current = null;
    if (active && frame.current?.hasPointerCapture(active.pointerId)) frame.current.releasePointerCapture(active.pointerId);
  };
  useEffect(() => {
    const element = frame.current;
    return () => {
      const active = drag.current; drag.current = null;
      if (active && element?.hasPointerCapture(active.pointerId)) element.releasePointerCapture(active.pointerId);
    };
  }, [imageUrl, layout, format, disabled, value.mode]);
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || !dimensions || event.button !== 0 || drag.current) return;
    const {clientWidth: width, clientHeight: height} = event.currentTarget;
    if (!width || !height) return;
    event.preventDefault(); event.currentTarget.focus({preventScroll: true});
    drag.current = {pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      width, height, fit: value, image: dimensions};
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!interactive || !active || active.pointerId !== event.pointerId) return;
    const {clientWidth: width, clientHeight: height} = event.currentTarget;
    if (width !== active.width || height !== active.height) {stopDrag(); return;}
    event.preventDefault();
    onChange({...active.fit, ...dragCoverFit(active.fit, event.clientX - active.x, event.clientY - active.y,
      active.image.width, active.image.height, active.width, active.height)});
  };
  const update = (key: "focus_x" | "focus_y" | "zoom", next: number) => onChange(clampAdDraftImageFit({...value, [key]: next}));

  return <section aria-labelledby={`${id}-heading`} className="mt-5 min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
    <h3 ref={heading} id={`${id}-heading`} tabIndex={-1} className="text-base font-black text-emerald-950 outline-none">{t(layout === "desktop" ? "fitDesktop" : "fitMobile")}</h3>
    <p className="mt-2 text-sm leading-6 text-neutral-600">{t(banner ? layout === "desktop" ? "bannerRatioDesktop" : "bannerRatioMobile"
      : layout === "desktop" ? "cardRatioDesktop" : "cardRatioMobile")}</p>
    <fieldset disabled={disabled} className="mt-4 min-w-0">
      <legend className="text-sm font-bold">{t("fitMode")}</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {(["contain", "cover"] as const).map(mode => <label key={mode} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${value.mode === mode ? "border-emerald-700 bg-white text-emerald-950" : "border-neutral-300 bg-white text-neutral-700"}`}>
          <input type="radio" name={`${id}-mode`} value={mode} checked={value.mode === mode} className="accent-emerald-700"
            onChange={() => {stopDrag(); onChange({...value, mode});}} />{t(mode === "contain" ? "fitContain" : "fitCover")}
        </label>)}
      </div>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{t(cover ? "fitCoverHelp" : "fitContainHelp")}</p>
    </fieldset>
    <div className={`mx-auto mt-4 min-w-0 ${layout === "mobile" ? "max-w-[360px]" : "max-w-none"}`}>
      <div ref={frame} role="group" aria-label={t("fitPreview")} aria-describedby={`${id}-controls`} tabIndex={interactive ? 0 : -1}
        className={`mx-auto ${!banner && layout === "desktop" ? "max-w-[360px]" : ""} overflow-hidden rounded-xl border border-neutral-300 outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={{touchAction: interactive ? "none" : "auto"}}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={() => {drag.current = null;}}
        onKeyDown={event => {
          if (!interactive || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
          event.preventDefault(); stopDrag(); const step = event.shiftKey ? 50 : 10;
          update(event.key === "ArrowLeft" || event.key === "ArrowRight" ? "focus_x" : "focus_y",
            (event.key === "ArrowLeft" || event.key === "ArrowRight" ? value.focus_x : value.focus_y)
              + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -step : step));
        }}>
        {banner ? <AdvertisingBannerImage imageUrl={imageUrl} fit={value} layout={layout} alt=""
          fallback={t("bannerImageError")} onDimensions={next => {setDimensions(next); setLoadFailed(!next);}} />
          : <AdvertisingFittedImage imageUrl={imageUrl} fit={value} alt="" aspectRatio={ADVERTISING_CARD_RATIOS[layout]}
            fallback={t("bannerImageError")} onDimensions={next => {setDimensions(next); setLoadFailed(!next);}} />}
      </div>
    </div>
    <p id={`${id}-controls`} className="mt-3 text-xs leading-5 text-neutral-600">{t(cover ? "fitControlsHelp" : "fitContainHelp")}</p>
    {cover ? <fieldset disabled={!interactive} className="mt-4 grid min-w-0 gap-4 sm:grid-cols-3">
      <legend className="sr-only">{t("fitControlsHelp")}</legend>
      {(["zoom", "focus_x", "focus_y"] as const).map(key => <label key={key} className="block min-w-0 text-sm font-semibold">
        <span className="flex justify-between gap-2"><span>{t(key === "zoom" ? "fitZoom" : key === "focus_x" ? "fitHorizontal" : "fitVertical")}</span>
          <span className="tabular-nums text-neutral-500">{Math.round(value[key] / 10)}%</span></span>
        <input type="range" min={key === "zoom" ? 1000 : 0} max={key === "zoom" ? 2000 : 1000} step={10}
          value={value[key]} onChange={event => {stopDrag(); update(key, Number(event.target.value));}} className="mt-2 min-h-11 w-full accent-emerald-700" />
      </label>)}
    </fieldset> : null}
    {banner && layout === "mobile" ? <p className="mt-3 text-sm leading-6 text-neutral-600">{t("bannerMobileHelp")}</p> : null}
    {loadFailed ? <p role="alert" className="mt-3 text-sm text-rose-700">{t("bannerImageError")}</p> : null}
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" className={`${button} border-emerald-900 bg-emerald-900 text-white`} disabled={disabled || !dimensions} onClick={() => {stopDrag(); onApply();}}>{t("fitApply")}</button>
      <button type="button" className={`${button} border-neutral-300 bg-white`} onClick={() => {stopDrag(); onCancel();}}>{t("fitCancel")}</button>
      <button type="button" className={`${button} border-transparent text-neutral-600`} disabled={disabled} onClick={() => {stopDrag(); onChange({...DEFAULT_AD_DRAFT_IMAGE_FIT, mode: value.mode});}}>{t("fitReset")}</button>
    </div>
    <p className="mt-3 text-xs leading-5 text-neutral-500">{t("fitApplyHelp")}</p>
  </section>;
}
