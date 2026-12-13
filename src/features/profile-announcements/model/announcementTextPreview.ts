const PREVIEW_CHARACTERS = 350;
const PREVIEW_LINES = 5;

/** A deterministic prefix keeps server/client renders equal and preserves line
 * breaks. This is presentation only: the complete saved text remains unchanged. */
export function announcementTextPreview(text: string): string {
  const characters = Array.from(text);
  let end = Math.min(characters.length, PREVIEW_CHARACTERS);
  let lines = 1;
  for (let index = 0; index < end; index++) {
    if (characters[index] === "\n" && ++lines > PREVIEW_LINES) {end = index; break;}
  }
  if (!characters.slice(end).join("").trim()) return text;

  // Prefer a complete word near the limit; scripts without spaces remain valid.
  if (end === PREVIEW_CHARACTERS && !/\s/u.test(characters[end] ?? "")) {
    const earliest = Math.floor(end * 0.75);
    for (let index = end - 1; index >= earliest; index--) {
      if (/\s/u.test(characters[index])) {end = index; break;}
    }
  }
  return characters.slice(0, end).join("").trimEnd() + "…";
}
