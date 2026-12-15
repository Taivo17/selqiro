export const ANNOUNCEMENT_PREVIEW_LINES = 4;

/** Measure the complete paragraph, including when its visible box is clamped.
 * A character count cannot predict how many lines fit on a narrow phone. */
export function observeAnnouncementTextOverflow(element: HTMLParagraphElement, onChange: (overflowing: boolean) => void): () => void {
  const document = element.ownerDocument;
  const view = document.defaultView;
  if (!view) return () => {};

  let active = true;
  let frame: number | null = null;
  const measure = () => {
    frame = null;
    if (!active || element.clientWidth === 0) return;
    const lineHeight = Number.parseFloat(view.getComputedStyle(element).lineHeight);
    if (!Number.isFinite(lineHeight) || lineHeight <= 0) return;
    // scrollHeight is rounded to whole CSS pixels; tolerate that rounding.
    onChange(element.scrollHeight > lineHeight * ANNOUNCEMENT_PREVIEW_LINES + 1);
  };
  const schedule = () => {
    if (active && frame === null) frame = view.requestAnimationFrame(measure);
  };
  const observer = typeof view.ResizeObserver === "undefined" ? null : new view.ResizeObserver(schedule);
  observer?.observe(element);
  view.addEventListener("resize", schedule);
  document.fonts?.addEventListener("loadingdone", schedule);
  void document.fonts?.ready.then(schedule);
  schedule();

  return () => {
    active = false;
    if (frame !== null) view.cancelAnimationFrame(frame);
    observer?.disconnect();
    view.removeEventListener("resize", schedule);
    document.fonts?.removeEventListener("loadingdone", schedule);
  };
}
