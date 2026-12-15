"use client";

import { useId, type CSSProperties } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementLinkClass } from "../../../shared/marketplace/announcementTheme";
import { announcementMessages } from "../model/messages";
import { useAnnouncementText } from "../model/useAnnouncementText";
import { ANNOUNCEMENT_PREVIEW_LINES } from "../model/announcementTextPreview";

const previewStyle: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: ANNOUNCEMENT_PREVIEW_LINES,
  overflow: "hidden",
};

export default function AnnouncementText({text}: {text: string}) {
  const {t} = useV2Translation(announcementMessages);
  const bodyId = useId();
  const {textRef, toggleRef, expandable, expanded, toggle} = useAnnouncementText(text);
  return <div>
    <p id={bodyId} ref={textRef} style={expanded ? undefined : previewStyle}
      className="whitespace-pre-line text-base leading-7 text-neutral-800 [overflow-wrap:anywhere]">{text}</p>
    {expandable ? <button ref={toggleRef} type="button" aria-expanded={expanded} aria-controls={bodyId}
      className={`mt-1 inline-flex min-h-11 scroll-mt-24 scroll-mb-28 items-center rounded-md py-2 text-sm underline underline-offset-4 ${announcementLinkClass}`}
      onClick={toggle}>
      {t(expanded ? "showLessText" : "showFullText")}
    </button> : null}
  </div>;
}
