"use client";

import { useEffect, useRef } from "react";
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
  opensViewer?: boolean;
  onSelect: () => void;
};

export function PublicPhotoThumbnail({ photo, index, count, selected, mainImageReady, opensViewer = false, onSelect }: Props) {
  const { t } = useV2Translation(publicUiMessages);
  const { t: imageText } = useV2Translation(publicImageMessages);
  const original = photo.thumbnailSrc || photo.src;
  const source = publicMediaVariant(original, "thumbnail");
  const {ref, key, src, failed, loading, onLoad, onError, retry} = usePublicImage(source, true);
  const recovery = useRef<{source: typeof source; mainSource: string; mainSucceeded: boolean; used: boolean} | null>(null);

  useEffect(() => {
    if (!recovery.current || recovery.current.source !== source || recovery.current.mainSource !== photo.src) {
      recovery.current = {source, mainSource: photo.src, mainSucceeded: false, used: false};
    }
    const attempt = recovery.current;
    // A successful main read only justifies retrying its own representation.
    // A distinct legacy thumbnail URL can still be retried explicitly.
    if (mainImageReady && original === photo.src) attempt.mainSucceeded = true;
    if (failed && attempt.mainSucceeded && !attempt.used) {
      attempt.used = true;
      retry();
    }
  }, [mainImageReady, original, source, photo.src, failed, retry]);

  const label = t(opensViewer ? "enlarge_image_of_count" : "show_image_of_count", { index: index + 1, count });
  return <button type="button" aria-label={failed ? `${label}. ${imageText("retry")}` : label}
    aria-pressed={opensViewer ? undefined : selected} aria-haspopup={opensViewer ? "dialog" : undefined}
    onClick={event => {
      // Safari does not always focus a pointer-activated button. The viewer
      // must return focus to this exact thumbnail when it closes.
      if (opensViewer) event.currentTarget.focus();
      onSelect();
      if (failed) retry();
    }}
    className={"relative h-20 w-24 shrink-0 rounded-[18px] border-2 p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 md:w-28 "
      + (opensViewer ? "cursor-zoom-in border-neutral-200 bg-white hover:border-neutral-400" : selected ? "border-amber-500 bg-amber-50" : "border-transparent hover:border-neutral-300")}>
    {/* Observer/queue control when src is attached; native lazy loading must not hold an already granted slot. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img key={key} ref={ref} src={src} alt="" decoding="async" fetchPriority="low" draggable={false}
      onLoad={onLoad} onError={onError} referrerPolicy="no-referrer"
      className={`h-full w-full rounded-[14px] object-cover object-[center_40%] ${failed || loading ? "invisible" : ""}`} />
    {failed || loading ? <span aria-hidden="true"
      className="pointer-events-none absolute inset-0.5 flex flex-col items-center justify-center gap-1 rounded-[14px] bg-neutral-100 px-1 text-center text-xs text-neutral-500">
      <span>{index + 1}</span>
      <span>{imageText(failed ? "retry" : "loading")}</span>
    </span> : null}
  </button>;
}
