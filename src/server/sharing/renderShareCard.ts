import "server-only";
import path from "node:path";
import sharp, {type OverlayOptions} from "sharp";
import type { ShareImageKind } from "../../shared/sharing/shareImageLink";
import type { PublicOfferPreview } from "./anonymousOfferPreview";
import { artwork, cardTheme } from "./cardArtwork";

const fontfile = path.join(process.cwd(),"src/server/sharing/fonts/Manrope_700Bold.ttf");
const charcoal = "#152621", muted = "#475F57";
const svg = (width: number, height: number, drawing: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${drawing}</svg>`);
const mask = svg(572,566,'<rect width="572" height="566" rx="36" fill="white"/>');

function textLayer(text: string, size: number, color: string, wrapWidth?: number) {
  const clean = text.replace(/[\p{Cc}\p{Cf}]/gu," ").replace(/\s+/gu," ").trim()
    .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return sharp({text:{
    text: `<span foreground="${color}">${clean}</span>`, font: "Manrope Bold " + size, fontfile,
    rgba: true, dpi: 72, ...(wrapWidth ? {width: wrapWidth, wrap: "word-char" as const} : {}),
  }}).png().toBuffer({resolveWithObject:true});
}

async function heading(value: string, column: number) {
  const normalized = value.replace(/[\p{Cc}\p{Cf}]/gu," ").trim().normalize("NFC");
  const text = normalized && !/https?:\/\/|www\.|\S@\S/iu.test(normalized) ? normalized : "Selqiro";
  const parts = Array.from(new Intl.Segmenter("et",{granularity:"grapheme"}).segment(text), p=>p.segment);
  for (const [size, limit] of [[64,52],[54,52],[48,44],[48,29],[46,20],[44,12]]) {
    const title = parts.length > limit ? parts.slice(0,limit).join("").trimEnd()+"…" : text;
    const row = await textLayer(title,size,charcoal,column);
    if (row.info.height <= 199 && row.info.width <= column) return row;
  }
  return textLayer("Selqiro",60,charcoal);
}

// No partial amounts or missing periods. Omit a fact if the full label cannot fit.
async function oneLine(value: string | undefined, size: number, color: string, width: number) {
  if (!value || value.length > 64) return null;
  const row = await textLayer(value,size,color);
  if (row.info.width <= width) return row;
  const smaller = Math.floor(size * width / row.info.width) - 1;
  if (smaller < 24) return null;
  const result = await textLayer(value,smaller,color);
  return result.info.width <= width ? result : null;
}

async function cover(kind: ShareImageKind, photo: Buffer | null) {
  if (kind !== "job" && photo) {
    // The photo has already been scaled within 700 × 566. Preserve its aspect ratio.
    const {width, height} = await sharp(photo).metadata();
    if (width > 700 || height > 566) throw new Error("invalid_card_photo_size");
    const slot = Math.max(478, width);
    return {input: photo, left: 1168 - slot + Math.floor((slot-width)/2),
      top: Math.floor((630-height)/2), column: 1168 - slot - 106};
  }
  const layers: OverlayOptions[] = photo ? [{input:photo, left:106, top:143}] : [];
  const input = await sharp(artwork(kind,!!photo)).composite([...layers,{input:mask,blend:"dest-in"}]).png().toBuffer();
  return {input,left:596,top:32,column:506};
}

export async function renderShareCard(kind: ShareImageKind, preview: PublicOfferPreview, photo: Buffer | null) {
  const theme = cardTheme(kind);
  const {column, ...art} = await cover(kind,photo);
  const right = 58 + column;
  const count = kind === "shop" && preview.shopCount ?
    preview.shopCount + (preview.shopCount === "1" ? " kuulutus" : " kuulutust") : undefined;
  const wordmark = await textLayer("Selqiro",41,charcoal);
  const tag = await textLayer(theme.label,24,theme.ink);
  const title = await heading(preview.title,column);
  const info = await oneLine(count ?? preview.price,45,theme.ink,column);
  const region = await oneLine(preview.region,28,muted,column-48);
  const bottom = region ?? await textLayer(kind === "shop" ? "Vaata poodi" : "Vaata pakkumist",28,muted);
  const groupHeight = title.info.height + (info ? 40 + info.info.height : 0);
  const top = 315 - Math.round(groupHeight/2);
  const badgeWidth = tag.info.width+52;
  const badgeLeft = right-badgeWidth;
  const icon = region
    ? '<path d="M17 33C10 25 4 20 4 13a13 13 0 0 1 26 0c0 7-6 12-13 20Z"/><circle cx="17" cy="13" r="4"/>'
    : '<path d="M6 28L28 6M7 6H28V27"/>';
  const decoration = svg(1200,630,`
    <rect x="${badgeLeft}" y="57" width="${badgeWidth}" height="52" rx="26" fill="${theme.soft}"/>
    <path d="M58 495H${right}" stroke="#DBE4E0" stroke-width="2"/>
    <g transform="translate(57 531)" fill="none" stroke="${muted}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${icon}</g>`);
  const layers: OverlayOptions[] = [
    {input:decoration,top:0,left:0},
    {input:wordmark.data, left:58, top:83-Math.floor(wordmark.info.height/2)},
    {input:tag.data, left:badgeLeft+26, top:83-Math.floor(tag.info.height/2)},
    {input:title.data, left:58, top},
    {input:bottom.data, left:107, top:549-Math.floor(bottom.info.height/2)},
    art,
  ];
  if (info) layers.push({input:info.data,left:58,top:top+title.info.height+40});
  return sharp({create:{width:1200,height:630,channels:3,background:"#FCFBF7"}})
    .composite(layers).png({compressionLevel:6}).toBuffer();
}
