import "server-only";
import { createMediaVariantWorkQueue } from "../listing-publication/web/fixedMediaVariant";
import { publicShareUrl, type ShareImageKind } from "../../shared/sharing/shareImageLink";
import { publishedPreview } from "./sharePreview";
import { readCardPhoto } from "./sharePhoto";
import { renderShareCard } from "./renderShareCard";

const queue = createMediaVariantWorkQueue({active: 2, pending: 6, waitMs: 2000});
const headers = {
  "Cache-Control":"private, no-store, max-age=0",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer",
};
function unavailable() {
  return new Response(null,{status:404,headers});
}

export async function shareImageResponse(request: Request, kind: string, id: string) {
  if (kind !== "shop" && kind !== "listing" && kind !== "horse" && kind !== "job" && kind !== "service")
    return unavailable();
  const category: ShareImageKind = kind;
  const expected = publicShareUrl(category,id);
  if (!expected || new URL(request.url).search || request.signal.aborted) return unavailable();
  try {
    return await queue.run(async () => {
      const first = await publishedPreview(category,id);
      if (!first || first.url !== expected || request.signal.aborted) return unavailable();
      const photo = await readCardPhoto(category,first.image,request.signal);
      if (request.signal.aborted) return unavailable();
      const png = await renderShareCard(category,first,photo);
      if (png.length > 4*1024*1024 || request.signal.aborted) return unavailable();
      // No previously rendered PNG may survive a withdrawn or changed projection.
      const current = await publishedPreview(category,id);
      if (!current || JSON.stringify(current) !== JSON.stringify(first) || request.signal.aborted) return unavailable();
      return new Response(new Uint8Array(png), {headers:{...headers,"Content-Type":"image/png",
        "Content-Length":String(png.length)}});
    },request.signal);
  } catch { return unavailable(); }
}
