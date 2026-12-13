import { useState } from "react";
import { announcementTextPreview } from "./announcementTextPreview";

/** The disclosure belongs to one card and never requests or mutates a post. */
export function useAnnouncementText(text: string) {
  const [expandedText, setExpandedText] = useState<string | null>(null);
  const preview = announcementTextPreview(text);
  const expandable = preview !== text;
  const expanded = expandable && expandedText === text;
  return {
    expandable,
    expanded,
    visibleText: expanded ? text : preview,
    toggle: () => setExpandedText(expanded ? null : text),
  };
}
