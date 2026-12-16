"use client";
import Link from "next/link";
import type { MouseEvent } from "react";
import type { PublicJob } from "../../../entities/job/model/types";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { jobMessages } from "../../jobs/model/jobMessages";
import { jobLocation, jobSalary } from "../../jobs/model/jobForm";

export function newsJobHref(item: Pick<PublicJob, "content_id">) {
  return `/v2/job/${encodeURIComponent(item.content_id)}`;
}
export default function NewsJobPreview({item, onOpen}: {
  item: PublicJob;
  onOpen: (event: MouseEvent<HTMLAnchorElement>, item: PublicJob) => void;
}) {
  const {language, t} = useV2Translation(jobMessages), content = item.content;
  const location = jobLocation(content, language), salary = jobSalary(content, t);
  return <article data-news-anchor={`job:${item.content_id}`} className="h-full min-w-0 overflow-hidden rounded-2xl border border-blue-200 bg-white">
    <Link href={newsJobHref(item)} prefetch={false} onClick={event => onOpen(event, item)}
      className="flex h-full flex-col p-3 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-blue-700 sm:p-4">
      <span className="self-start rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900">{t(content.employmentType === "task" ? "task" : "employmentOffer")}</span>
      <h3 className="mt-3 line-clamp-3 break-words text-base font-bold leading-6">{content.title}</h3>
      {location ? <p className="mt-2 line-clamp-2 break-words text-sm text-neutral-600">{location}</p> : null}
      <p className="mt-2 text-sm text-blue-900">{t(content.workplaceType)}</p>
      <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-700">{content.description}</p>
      {salary ? <p className="mt-auto break-words pt-4 text-base font-bold text-neutral-950">{salary}</p> : null}
    </Link>
  </article>;
}
