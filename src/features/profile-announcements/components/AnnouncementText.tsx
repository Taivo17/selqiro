"use client";

import { useId } from "react";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { announcementLinkClass } from "../../../shared/marketplace/announcementTheme";
import { announcementMessages } from "../model/messages";
import { useAnnouncementText } from "../model/useAnnouncementText";

export default function AnnouncementText({text}: {text: string}) {
  const {t} = useV2Translation(announcementMessages);
  const bodyId = useId();
  const body = useAnnouncementText(text);
  return <div>
    <p id={bodyId} className="whitespace-pre-line text-base leading-7 text-neutral-800 [overflow-wrap:anywhere]">{body.visibleText}</p>
    {body.expandable ? <button type="button" aria-expanded={body.expanded} aria-controls={bodyId}
      className={`mt-1 inline-flex min-h-11 items-center rounded-md py-2 text-sm underline underline-offset-4 ${announcementLinkClass}`}
      onClick={body.toggle}>
      {t(body.expanded ? "showLessText" : "showFullText")}
    </button> : null}
  </div>;
}
