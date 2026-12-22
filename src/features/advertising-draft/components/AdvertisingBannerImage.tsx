"use client";
import type {ReactNode} from "react";
import type {AdDraftImageFit} from "../../../entities/advertising-draft/model/presentation";
import AdvertisingFittedImage, {type AdvertisingImageDimensions} from "./AdvertisingFittedImage";

export type AdvertisingPreviewLayout = "desktop" | "mobile";
export type {AdvertisingImageDimensions} from "./AdvertisingFittedImage";
export const ADVERTISING_BANNER_RATIOS = Object.freeze({desktop: "5 / 1", mobile: "2 / 1"});

/** Prepared artwork keeps its established device ratio in fitting and preview. */
export default function AdvertisingBannerImage({imageUrl, fit, layout, alt, fallback, onDimensions}: {
  imageUrl: string | null; fit: AdDraftImageFit; layout: AdvertisingPreviewLayout; alt: string;
  fallback: ReactNode; onDimensions?: (value: AdvertisingImageDimensions | null) => void;
}) {
  return <AdvertisingFittedImage imageUrl={imageUrl} fit={fit} alt={alt} fallback={fallback}
    aspectRatio={ADVERTISING_BANNER_RATIOS[layout]} onDimensions={onDimensions} />;
}
