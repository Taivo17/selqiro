"use client";

import {useId} from "react";
import type {AdDraftImageFit} from "../../../entities/advertising-draft/model/presentation";
import type {EditableDraftPhoto} from "../../../shared/drafts/editableDraftStore";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {advertisingDraftMessages} from "../model/messages";
import type {useAdvertisingPhoto} from "../model/useAdvertisingPhoto";
import type {AdvertisingPreviewLayout} from "./AdvertisingBannerImage";
import AdvertisingImageFitEditor from "./AdvertisingImageFitEditor";

type Props = Readonly<{
  banner: boolean; editable: boolean; image: EditableDraftPhoto | null; photo: ReturnType<typeof useAdvertisingPhoto>;
  mobileImage: EditableDraftPhoto | null; mobilePhoto: ReturnType<typeof useAdvertisingPhoto>;
  missingImage: boolean; fitting: Readonly<{layout: AdvertisingPreviewLayout; value: AdDraftImageFit}> | null;
  onStartFit: (layout: AdvertisingPreviewLayout) => void; onChangeFit: (value: AdDraftImageFit) => void;
  onApplyFit: () => void; onCancelFit: () => void;
}>;
const button = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";

export default function AdvertisingDraftMedia({banner, editable, image, photo, mobileImage, mobilePhoto,
  missingImage, fitting, onStartFit, onChangeFit, onApplyFit, onCancelFit}: Props) {
  const {t} = useV2Translation(advertisingDraftMessages), id = useId();
  const fittedImage = fitting?.layout === "mobile" && mobileImage ? mobileImage : image;
  const fittedPhoto = fitting?.layout === "mobile" && mobileImage ? mobilePhoto : photo;
  return <section className={banner ? "mb-7 min-w-0 border-b border-neutral-100 pb-7" : "mt-7 min-w-0 border-t border-neutral-100 pt-6"} aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`} className="text-xl font-black">{t(banner ? "bannerPhotoTitle" : "photoTitle")}</h2>
    <p id={`${id}-help`} className="mt-2 text-sm leading-6 text-neutral-500">{t(banner ? "bannerPhotoHelp" : "photoHelp")}</p>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <label className={`${button} relative overflow-hidden border-neutral-300 bg-white ${!editable ? "opacity-50" : "cursor-pointer hover:border-neutral-500"}`}>
        {image ? t("replacePhoto") : t("choosePhoto")}
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={image ? t("replacePhoto") : t("choosePhoto")}
          aria-describedby={`${id}-help${missingImage ? ` ${id}-issue` : ""}`} aria-invalid={missingImage}
          disabled={!editable} className="absolute inset-0 w-full cursor-pointer opacity-0 focus-visible:opacity-20"
          onClick={photo.captureSelection} onChange={event => {const file = event.target.files?.[0]; event.target.value = ""; if (file) onCancelFit(); void photo.select(file);}} />
      </label>
      {image ? <button type="button" className={`${button} border-neutral-200 bg-white text-neutral-600`} disabled={!editable}
        onClick={() => {if (!mobileImage || window.confirm(t("removePhotosConfirm"))) {onCancelFit(); mobilePhoto.remove(); photo.remove();}}}>
        {t(mobileImage ? "removePhotos" : "removePhoto")}</button> : null}
      {image ? (["desktop", ...(mobileImage ? [] : ["mobile"])] as AdvertisingPreviewLayout[]).map(layout => <button key={layout} type="button"
        className={`${button} border-emerald-200 bg-emerald-50 text-emerald-950`} disabled={!editable || !photo.imageUrl || !!fitting}
        onClick={() => onStartFit(layout)}>{t(layout === "desktop" ? "fitDesktop" : "fitMobile")}</button>) : null}
    </div>
    {image ? <p className="mt-3 break-all text-xs text-neutral-500">{image.name}</p> : null}
    {photo.processing ? <p role="status" className="mt-3 text-sm text-neutral-600">{t("photoProcessing")}</p> : null}
    {photo.error ? <p role="alert" className="mt-3 text-sm text-rose-700">{t("photoError")}</p> : null}
    {missingImage ? <p id={`${id}-issue`} className="mt-3 text-sm font-medium text-rose-700">{t("bannerImageRequired")}</p> : null}
    {image ? <div className="mt-5 min-w-0 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
      <h3 id={`${id}-mobile-heading`} className="text-sm font-bold text-neutral-900">{t("mobilePhotoTitle")}</h3>
      <p id={`${id}-mobile-help`} className="mt-2 text-sm leading-6 text-neutral-600">
        {t(mobileImage ? "mobileImageSeparate" : "mobileImageShared")} {t(banner ? "mobilePhotoHelp" : "mobilePhotoCardHelp")}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className={`${button} relative overflow-hidden border-neutral-300 bg-white ${!editable ? "opacity-50" : "cursor-pointer hover:border-neutral-500"}`}>
          {t(mobileImage ? "replaceMobilePhoto" : "addMobilePhoto")}
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={t(mobileImage ? "replaceMobilePhoto" : "addMobilePhoto")}
            aria-describedby={`${id}-mobile-help`} disabled={!editable}
            className="absolute inset-0 w-full cursor-pointer opacity-0 focus-visible:opacity-20"
            onClick={mobilePhoto.captureSelection} onChange={event => {
              const file = event.target.files?.[0]; event.target.value = "";
              if (file) onCancelFit(); void mobilePhoto.select(file);
            }} />
        </label>
        {mobileImage ? <button type="button" className={`${button} border-neutral-200 bg-white text-neutral-600`} disabled={!editable}
          onClick={() => {onCancelFit(); mobilePhoto.remove();}}>{t("removeMobilePhoto")}</button> : null}
        {mobileImage ? <button type="button" className={`${button} border-emerald-200 bg-emerald-50 text-emerald-950`}
          disabled={!editable || !mobilePhoto.imageUrl || !!fitting} onClick={() => onStartFit("mobile")}>{t("fitMobile")}</button> : null}
      </div>
      {mobileImage ? <p className="mt-3 break-all text-xs text-neutral-500">{mobileImage.name}</p> : null}
      {mobilePhoto.processing ? <p role="status" className="mt-3 text-sm text-neutral-600">{t("photoProcessing")}</p> : null}
      {mobilePhoto.error ? <p role="alert" className="mt-3 text-sm text-rose-700">{t("photoError")}</p> : null}
    </div> : null}
    {fitting && fittedImage && fittedPhoto.imageUrl ? <AdvertisingImageFitEditor key={`${fittedImage.id}:${fittedPhoto.imageUrl}:${fitting.layout}`}
      imageUrl={fittedPhoto.imageUrl} value={fitting.value} layout={fitting.layout} format={banner ? "banner" : "card"} disabled={!editable}
      onChange={onChangeFit} onApply={onApplyFit} onCancel={onCancelFit} /> : null}
  </section>;
}
