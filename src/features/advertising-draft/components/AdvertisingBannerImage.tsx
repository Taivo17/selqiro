"use client";
import {useState, type ReactNode} from "react";
import type {AdDraftImageFit} from "../../../entities/advertising-draft/model/presentation";
import {coverImageStyle} from "../../../shared/profile-media/ProfileCover";

export type AdvertisingPreviewLayout = "desktop" | "mobile";
export type AdvertisingImageDimensions = Readonly<{width: number; height: number}>;
export const ADVERTISING_BANNER_RATIOS = Object.freeze({desktop: "5 / 1", mobile: "2 / 1"});

/** Only the owner's locally prepared/read-back blob is rendered. The same
 * geometry is used by fitting and preview; no destination or remote image loads. */
export default function AdvertisingBannerImage({imageUrl, fit, layout, alt, fallback, onDimensions}: {
  imageUrl: string | null; fit: AdDraftImageFit; layout: AdvertisingPreviewLayout; alt: string;
  fallback: ReactNode; onDimensions?: (value: AdvertisingImageDimensions | null) => void;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const source = imageUrl?.startsWith("blob:") ? imageUrl : null;
  return <div className="relative isolate w-full overflow-hidden bg-neutral-100"
    style={{aspectRatio: ADVERTISING_BANNER_RATIOS[layout]}}>
    {source && source !== failed
      // eslint-disable-next-line @next/next/no-img-element -- Private local blob; no optimizer or external image request.
      ? <img key={source} src={source} alt={alt} draggable={false}
        className="absolute inset-0 h-full w-full select-none"
        style={fit.mode === "cover" ? {...coverImageStyle(fit), objectFit: "cover"} : {objectFit: "contain"}}
        onLoad={event => {
          const {naturalWidth: width, naturalHeight: height} = event.currentTarget;
          if (width > 0 && height > 0) onDimensions?.({width, height});
          else {setFailed(source); onDimensions?.(null);}
        }}
        onError={() => {setFailed(source); onDimensions?.(null);}} />
      : <div className="absolute inset-0 flex items-center justify-center overflow-hidden px-3 py-2 text-center text-xs leading-5 text-neutral-500 sm:text-sm">{fallback}</div>}
  </div>;
}
