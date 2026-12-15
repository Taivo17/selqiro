/** Reveal an offer for keyboard focus or detail return without moving the page or changing focus. */
export function revealNewsOfferInStrip(anchor: HTMLElement | null | undefined) {
  const strip = anchor?.closest<HTMLElement>("[data-news-offer-strip]");
  if (!anchor || !strip || strip.scrollWidth <= strip.clientWidth) return;
  const card = anchor.getBoundingClientRect(), viewport = strip.getBoundingClientRect();
  const left = card.left < viewport.left ? card.left - viewport.left : card.right > viewport.right ? card.right - viewport.right : 0;
  if (left) strip.scrollBy({left, behavior: "auto"});
}
