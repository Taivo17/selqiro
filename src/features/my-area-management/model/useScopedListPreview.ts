"use client";
import { useState } from "react";

export const MY_AREA_PREVIEW_LIMIT = 5;

/** Expanded lists belong to the active profile, including its lease generation.
 * A changed scope is collapsed during render, before any effects can run. */
export function useScopedListPreview(scope: string) {
  const [selection, setSelection] = useState({scope, expanded: false});
  if (selection.scope !== scope) setSelection({scope, expanded: false});
  const expanded = selection.scope === scope && selection.expanded;
  return {
    expanded,
    limit: MY_AREA_PREVIEW_LIMIT,
    expand: () => setSelection({scope, expanded: true}),
    collapse: () => setSelection({scope, expanded: false}),
    toggle: () => setSelection(current => ({scope, expanded: current.scope !== scope || !current.expanded})),
  };
}
