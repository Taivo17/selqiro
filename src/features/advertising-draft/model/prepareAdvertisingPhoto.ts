import { AD_DRAFT_LIMITS } from "../../../entities/advertising-draft/model/protocol";
import { prepareListingPhoto } from "../../../entities/listing/model/listingPhotoPreparation";
import { readSelectedImageInfo } from "../../../shared/media/localImageHeader";
import { decodeLocalImage } from "../../../shared/media/localImageDecode";

/** Prepare a bounded private upload; originals and the older browser draft are
 * untouched. WebP preserves the transparency of logos. The server decodes and
 * validates the uploaded bytes independently before storing its rendition. */
export async function prepareAdvertisingPhoto(source: Blob, signal?: AbortSignal): Promise<Blob> {
  const check = () => {if (signal?.aborted) throw new Error("context_changed");};
  const prepared = await prepareListingPhoto(source, signal); check();
  if (prepared.bytes.size <= AD_DRAFT_LIMITS.uploadBytes) return prepared.bytes;
  const info = await readSelectedImageInfo(prepared.bytes, check); check();
  const scale = Math.min(1, 1280 / Math.max(info.width, info.height));
  const decoded = await decodeLocalImage(info, Math.max(1, Math.round(info.width * scale)), Math.max(1, Math.round(info.height * scale)), signal);
  const canvas = document.createElement("canvas");
  try {
    check();
    const ratio = Math.min(1, 1280 / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * ratio)), height = Math.max(1, Math.round(decoded.height * ratio));
    const swapped = info.orientation >= 5;
    canvas.width = swapped ? height : width; canvas.height = swapped ? width : height;
    const context = canvas.getContext("2d"); if (!context) throw new Error("image_rejected");
    switch (info.orientation) {
      case 2: context.transform(-1, 0, 0, 1, canvas.width, 0); break;
      case 3: context.transform(-1, 0, 0, -1, canvas.width, canvas.height); break;
      case 4: context.transform(1, 0, 0, -1, 0, canvas.height); break;
      case 5: context.transform(0, 1, 1, 0, 0, 0); break;
      case 6: context.transform(0, 1, -1, 0, canvas.width, 0); break;
      case 7: context.transform(0, -1, -1, 0, canvas.width, canvas.height); break;
      case 8: context.transform(0, -1, 1, 0, 0, canvas.height); break;
    }
    context.drawImage(decoded.source, 0, 0, width, height);
    for (const quality of [0.82, 0.65]) {
      const bytes = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", quality)); check();
      if (bytes && bytes.type === "image/webp" && bytes.size > 0 && bytes.size <= AD_DRAFT_LIMITS.uploadBytes) return bytes;
    }
    throw new Error("image_rejected");
  } finally {decoded.dispose(); canvas.width = 0; canvas.height = 0;}
}
