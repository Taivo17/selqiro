"use client";

import { renderUiMessage } from "@/lib/i18n/interfaceMessage";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { publicUiMessages } from "@/lib/i18n/catalogs/publicUi";
import ProfileAvatar from "../../../shared/profile-media/ProfileAvatar";
import ProfileCover from "../../../shared/profile-media/ProfileCover";


import {
  useCallback,
  useState,
} from "react";
import { usePublicProfile } from "../model/usePublicProfile";
import PublicProfileListingsSection from "./PublicProfileListingsSection";
import PublicProfileServicesSection from "./PublicProfileServicesSection";
import ProviderControlsBoundary from "../../viewer-provider-controls/components/ProviderControlsBoundary";
import PublicProfileProviderMenu from "./PublicProfileProviderMenu";
import ProfileFollowButton from "../../profile-following/components/ProfileFollowButton";
import PublicProfileJobsSection from "../../jobs/components/PublicProfileJobsSection";
import { profileEditorMessages } from "../../profile-editor/i18n/messages";
import PublicProfileLocationCard from "./PublicProfileLocationCard";
import PublicProfileAnnouncementsSection from "../../profile-announcements/components/PublicProfileAnnouncementsSection";

type ExpandedPublicProfileSection =
  | "services"
  | "listings"
  | "jobs"
  | "announcements"
  | null;

type ExpandedPublicProfileState = {
  slug: string;
  section:
    ExpandedPublicProfileSection;
};

function LoadingState() {
  return (
    <section className="overflow-hidden rounded-[34px] border border-black/5 bg-white shadow-sm">
      <div className="h-56 bg-gradient-to-br from-neutral-100 to-neutral-200" />
      <div className="px-6 pb-7 md:px-8">
        <div className="-mt-16 h-32 w-32 rounded-full border-4 border-white bg-white shadow-lg" />
        <div className="mt-4 h-9 w-64 rounded-full bg-neutral-100" />
        <div className="mt-3 h-5 w-96 max-w-full rounded-full bg-neutral-100" />
      </div>
    </section>
  );
}

function ErrorState({ error }: { error: string }) {
  const { language: uiLanguage, t } = useV2Translation(publicUiMessages);

  return (
    <section className="rounded-[34px] border border-red-100 bg-red-50 p-8">
      <h1 className="text-3xl font-black text-red-950">
        {t("could_not_load_profile")} </h1>
      <p className="mt-3 text-sm leading-6 text-red-800">{renderUiMessage(uiLanguage, error)}</p>
    </section>
  );
}

function EmptyState() {
  const { t } = useV2Translation(publicUiMessages);

  return (
    <section className="rounded-[34px] border border-black/5 bg-white p-8 text-center shadow-sm">
      <h1 className="text-3xl font-black">{t("profile_not_found")}</h1>
      <p className="mt-3 text-sm leading-6 text-neutral-500">
        {t("this_profile_may_have_been_removed_or_made_private")} </p>
    </section>
  );
}

export default function PublicProfilePage({ slug }: { slug: string }) {
  return <ProviderControlsBoundary><PublicProfileContent slug={slug} /></ProviderControlsBoundary>;
}
function PublicProfileContent({slug}: {slug: string}) {
  const { t } = useV2Translation(publicUiMessages);
  const {t: profileText} = useV2Translation(profileEditorMessages);

  const { profile, loading, error } = usePublicProfile(slug);

  const [
    expandedProfileState,
    setExpandedProfileState,
  ] =
    useState<ExpandedPublicProfileState>({
      slug,
      section: null,
    });

  const expandedSection =
    expandedProfileState.slug === slug
      ? expandedProfileState.section
      : null;

  const handleServicesExpandedChange =
    useCallback(
      (nextExpanded: boolean) => {
        setExpandedProfileState(previous => !nextExpanded && (previous.slug !== slug || previous.section !== "services") ? previous : ({
          slug,
          section: nextExpanded
            ? "services"
            : null,
        }));
      },
      [slug]
    );

  const handleListingsShowAllChange =
    useCallback(
      (nextShowAll: boolean) => {
        setExpandedProfileState(previous => !nextShowAll && (previous.slug !== slug || previous.section !== "listings") ? previous : ({
          slug,
          section: nextShowAll
            ? "listings"
            : null,
        }));
      },
      [slug]
    );

  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} />;
  if (!profile) return <EmptyState />;

  const introduction = profile.bio?.trim() ? profile.bio : null;

  const identityLabel =
    profile.identityType === "business"
      ? t("business")
      : profile.identityType === "private"
        ? t("private_person")
        : t("profile");

  return (
    <div className="min-w-0 space-y-8">
      <section className="rounded-[34px] border border-black/5 bg-white shadow-sm">
        <ProfileCover url={profile.bannerUrl} fit={profile.bannerFit} className="h-56 w-full rounded-t-[34px]" />

        <div className="px-6 pb-7 md:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-4 md:flex-row md:items-start">
              <div className="relative z-10 -mt-16 h-32 w-32 shrink-0 rounded-full border-4 border-white bg-white shadow-lg">
                <ProfileAvatar url={profile.avatarUrl} name={profile.displayName} className="h-full w-full text-4xl" />
              </div>

              <div className="min-w-0 pt-2 md:pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="min-w-0 max-w-full text-3xl font-black tracking-tight [overflow-wrap:anywhere] sm:text-4xl">
                    {profile.displayName || t("profile")}
                  </h1>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                    {identityLabel}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-neutral-500">
                  <span className="min-w-0 max-w-full [overflow-wrap:anywhere]">{profile.locationLabel || t("location_unspecified")}</span>
                  <span>·</span>
                  <span>{t("selqiro_profile")}</span>
                  <span>·</span>
                  <span className="min-w-0 max-w-full [overflow-wrap:anywhere]">/{profile.slug}</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3 pt-0 empty:hidden md:pt-8">
              {profile.identityId ? <ProfileFollowButton identityId={profile.identityId} profileKey={slug} /> : null}
              <PublicProfileProviderMenu profile={profile} />
            </div>
          </div>
        </div>
      </section>

      <section className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          {introduction ? <section aria-labelledby="profile-introduction-title" className="min-w-0 rounded-[34px] border border-black/5 bg-white p-6 shadow-sm md:p-8">
            <h2 id="profile-introduction-title" className="text-2xl font-black">{profileText("bio")}</h2>
            <p className="mt-4 whitespace-pre-line text-base leading-7 text-neutral-700 [overflow-wrap:anywhere]">{introduction}</p>
          </section> : null}
          {profile.identityId ? <PublicProfileAnnouncementsSection key={"announcements-" + profile.identityId + "-" + profile.slug}
            profile={{...profile, identityId: profile.identityId}} expanded={expandedSection === "announcements"}
            onExpandedChange={expanded => setExpandedProfileState(previous => !expanded && (previous.slug !== slug || previous.section !== "announcements") ? previous : {slug, section: expanded ? "announcements" : null})} /> : null}
          <PublicProfileServicesSection
            key={`services-${profile.slug}`}
            profile={profile}
            expanded={
              expandedSection ===
              "services"
            }
            onExpandedChange={
              handleServicesExpandedChange
            }
          />

          <PublicProfileListingsSection
            key={`listings-${profile.identityId ?? "legacy"}-${profile.slug}`}
            profile={profile}
            showAll={
              expandedSection ===
              "listings"
            }
            onShowAllChange={
              handleListingsShowAllChange
            }
          />
          {profile.identityId && (profile.identityType === "private" || profile.identityType === "business") ? <PublicProfileJobsSection key={`jobs-${profile.identityId}-${profile.slug}`}
            slug={profile.slug} identityId={profile.identityId} expanded={expandedSection === "jobs"} onExpandedChange={expanded => setExpandedProfileState(previous => !expanded && (previous.slug !== slug || previous.section !== "jobs") ? previous : {slug,section: expanded ? "jobs" : null})}/> : null}
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-28 lg:self-start">
          <section className="rounded-[30px] border border-black/5 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-neutral-400">
              {t("about_this_profile")} </p>

            <div className="mt-5 space-y-4 text-sm leading-6 text-neutral-700">
              {profile.websiteUrl ? <div className="rounded-2xl bg-[#fbfbfa] p-4">
                <p className="font-black">{profileText("website")}</p>
                <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer ugc nofollow" referrerPolicy="no-referrer"
                  className="mt-1 inline-flex min-h-11 items-center break-all font-semibold text-emerald-800 underline underline-offset-4">
                  {new URL(profile.websiteUrl).hostname} <span aria-hidden="true" className="ml-2">↗</span>
                </a>
                <p className="mt-1 text-xs leading-5 text-neutral-500">{profileText("externalNotice")}</p>
              </div> : null}

              <div className="rounded-2xl bg-[#fbfbfa] p-4">
                <p className="font-black">{t("location")}</p>
                <p className="mt-1 text-neutral-500 [overflow-wrap:anywhere]">
                  {profile.locationLabel || t("location_unspecified")}
                </p>
                {profile.businessAddress ? <p className="mt-1 whitespace-pre-line break-words text-neutral-600">{profile.businessAddress}</p> : null}
              </div>

              <div className="rounded-2xl bg-[#fbfbfa] p-4">
                <p className="font-black">{t("acting_as")}</p>
                <p className="mt-1 text-neutral-500">{identityLabel}</p>
              </div>
            </div>
          </section>

          <PublicProfileLocationCard key={`location-${profile.identityId ?? "legacy"}-${profile.slug}`} profile={profile} />
        </aside>
      </section>
    </div>
  );
}
