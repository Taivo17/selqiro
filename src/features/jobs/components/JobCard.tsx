"use client";
import Link from "next/link";
import type { PublicJob } from "../../../entities/job/model/types";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { getFeaturedOfferCardClass, getOfferTheme } from "../../../shared/marketplace/offerTheme";
import ProfileAvatar from "../../../shared/profile-media/ProfileAvatar";
import { jobMessages } from "../model/jobMessages";
import { jobDate,jobLocation,jobSalary } from "../model/jobForm";
import type { MouseEvent } from "react";
import FeaturedBadge from "../../../shared/discovery/FeaturedBadge";
export default function JobCard({job, distance, onRemember, compact = false, featured = false}: {job: PublicJob; distance?: string | null; onRemember?: (event: MouseEvent<HTMLAnchorElement>) => void; compact?: boolean; featured?: boolean}) {
  const {language,t} = useV2Translation(jobMessages), theme = getOfferTheme("job"), location = jobLocation(job.content,language), salary = jobSalary(job.content,t);
  return <Link href={`/v2/job/${job.content_id}`} aria-label={job.content.title} prefetch={false} onClick={onRemember}
    className={`group relative block h-full min-w-0 cursor-pointer rounded-[26px] border ${compact ? "p-3" : "p-5"} shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 motion-reduce:transition-none ${featured ? getFeaturedOfferCardClass("job") : `bg-white ${theme.border}`}`}>
    <article>
    {featured ? <FeaturedBadge /> : null}
    <div className={`flex min-w-0 items-center gap-3 ${featured ? "pr-10" : ""}`}>
      <ProfileAvatar url={job.employer.logo_url} name={job.employer.name} loading="lazy" decoding="async" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
        <p className="min-w-0 max-w-full truncate text-sm font-medium text-neutral-600">{job.employer.name}</p>
        {!compact && job.employer.identity_type ? <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-600">{t(job.employer.identity_type === "private" ? "privatePublisher" : "businessPublisher")}</span> : null}
      </div>
    </div>
    <h3 className={`mt-2 break-words font-black text-neutral-950 group-hover:text-blue-800 group-focus-visible:text-blue-800 ${compact ? "line-clamp-2 text-base leading-tight" : "text-xl leading-7"}`}>{job.content.title}</h3>
    <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold"><span className={`rounded-full px-3 py-1 ${theme.badge}`}>{t(job.content.employmentType === "task" ? "task" : "employmentOffer")}</span>
      {!compact && job.content.employmentType && job.content.employmentType !== "task" ? <span className="rounded-full bg-neutral-100 px-3 py-1 text-neutral-700">{t(job.content.employmentType)}</span> : null}
      <span className="rounded-full bg-neutral-100 px-3 py-1 text-neutral-700">{t(job.content.workplaceType)}</span>
      {!compact && job.content.workingTime ? <span className="rounded-full bg-neutral-100 px-3 py-1 text-neutral-700">{t(job.content.workingTime)}</span> : null}</div>
    {location ? <p className="mt-3 break-words text-sm text-neutral-600">{location}</p> : null}
    {distance ? <p className="mt-2 text-sm font-semibold text-blue-900">{distance}</p> : null}
    {salary ? <p className="mt-3 break-words font-bold text-neutral-950">{salary}</p> : null}
    <p className="mt-4 text-xs text-neutral-500">{t("validUntil",{date: jobDate(job.active_until,language)})}</p>
    </article>
  </Link>;
}
