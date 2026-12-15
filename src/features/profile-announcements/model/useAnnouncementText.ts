import { useLayoutEffect, useRef, useState } from "react";
import { observeAnnouncementTextOverflow } from "./announcementTextPreview";

/** The disclosure belongs to one card and never requests or mutates a post. */
export function useAnnouncementText(text: string) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const collapseText = useRef<string | null>(null);
  const [expandedText, setExpandedText] = useState<string | null>(null);
  const [measurement, setMeasurement] = useState<{text: string; overflowing: boolean} | null>(null);
  const expanded = expandedText === text;
  const expandable = expanded || (measurement?.text === text && measurement.overflowing);

  useLayoutEffect(() => {
    if (!textRef.current) return;
    return observeAnnouncementTextOverflow(textRef.current, overflowing => {
      setMeasurement(previous => previous?.text === text && previous.overflowing === overflowing ? previous : {text, overflowing});
    });
  }, [text]);

  useLayoutEffect(() => {
    if (expanded || collapseText.current !== text) return;
    collapseText.current = null;
    // Collapsing a long post must not leave the reader far below its control.
    // The existing button retains keyboard focus; scroll margins clear the shell.
    toggleRef.current?.scrollIntoView({block: "nearest", inline: "nearest", behavior: "auto"});
  }, [expanded, text]);

  return {
    textRef,
    toggleRef,
    expandable,
    expanded,
    toggle: () => {
      if (!expandable) return;
      if (expanded) collapseText.current = text;
      setExpandedText(expanded ? null : text);
    },
  };
}
