"use client";

import { useEffect, useMemo } from "react";
import { publicUiMessages } from "../../../lib/i18n/catalogs/publicUi";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { publicImageMessages } from "./PublicImageStatus";
import { publicMediaVariant } from "./publicMediaVariant";
import { usePublicImage } from "./usePublicImage";
import type { PublicGalleryPhoto } from "./PublicPhotoGallery";

type Props = {
  photo: PublicGalleryPhoto;
  index: number;
  count: number;
  selected: boolean;
  mainImageReady: boolean;
  onSelect: () => void;
};

export function PublicPhotoThumbnail({ photo, index, count, selected, mainImageReady, onSelect }: Props) {
  const { t } = useV2Translation(publicUiMessages);
  const { t: imageText } = useV2Translation(publicImageMessages);
  const original = photo.thumbnailSrc || photo.src;
  const source = publicMediaVariant(original, "thumbnail");
  const image = usePublicImage(source, true);
  const recovery = useMemo(() => ({ mainSucceeded: false, used: false }), [source, photo.src]);

  useEffect(() => {
    // A successful main read only justifies retrying its own representation.
    // A distinct legacy thumbnail URL can still be retried explicitly.
    if (mainImageReady && original === photo.src) recovery.mainSucceeded = true;
    if (image.failed && recovery.mainSucceeded && !recovery.used) {
      recovery.used = true;
      image.retry();
    }
  }, [mainImageReady, original, photo.src, recovery, image.failed, image.retry]);

  const label = t("show_image_of_count", { index: index + 1, count });
  return <button type="button" aria-label={image.failed ? `${label}. ${imageText("retry")}` : label}
    aria-pressed={selected} onClick={() => { onSelect(); if (image.failed) image.retry(); }}
    className={"relative h-20 w-24 shrink-0 rounded-[18px] border-2 p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 md:w-28 "
      + (selected ? "border-amber-500 bg-amber-50" : "border-transparent hover:border-neutral-300")}>
    {/* Observer/queue control when src is attached; native lazy loading must not hold an already granted slot. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img key={image.key} ref={image.ref} src={image.src} alt="" decoding="async" fetchPriority="low" draggable={false}
      onLoad={image.onLoad} onError={image.onError} referrerPolicy="no-referrer"
      className={`h-full w-full rounded-[14px] object-cover object-[center_40%] ${image.failed || image.loading ? "invisible" : ""}`} />
    {image.failed || image.loading ? <span aria-hidden="true"
      className="pointer-events-none absolute inset-0.5 flex flex-col items-center justify-center gap-1 rounded-[14px] bg-neutral-100 px-1 text-center text-xs text-neutral-500">
      <span>{index + 1}</span>
      <span>{imageText(image.failed ? "retry" : "loading")}</span>
    </span> : null}
  </button>;
}
