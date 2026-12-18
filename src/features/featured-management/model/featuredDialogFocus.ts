/** Keep keyboard navigation inside the open modal even when the browser would
 * otherwise move from its last control to browser chrome. Radio groups remain
 * one tab stop; their ordinary arrow-key behavior is left to the browser. */
export function trapFeaturedDialogTab(node: HTMLDialogElement,
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault">) {
  if (event.key !== "Tab") return;
  const controls = Array.from(node.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href], [tabindex]"))
    .filter(element => element.tabIndex >= 0 && !element.matches(":disabled") && !element.closest("[hidden], [inert]")
      && element.getClientRects().length > 0);
  const stops = controls.filter(element => {
    const input = element as HTMLInputElement;
    if (element.tagName !== "INPUT" || input.type !== "radio" || !input.name) return true;
    const group = controls.filter(other => other.tagName === "INPUT" && (other as HTMLInputElement).type === "radio"
      && (other as HTMLInputElement).name === input.name && (other as HTMLInputElement).form === input.form) as HTMLInputElement[];
    return input === (group.find(radio => radio.checked) ?? group[0]);
  });
  const current = stops.indexOf(node.ownerDocument.activeElement as HTMLElement);
  const next = current < 0 ? event.shiftKey ? stops.length - 1 : 0
    : (current + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
  event.preventDefault();
  (stops[next] ?? node).focus();
}
