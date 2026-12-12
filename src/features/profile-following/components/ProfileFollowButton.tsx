"use client";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { profileFollowingMessages } from "../model/messages";
import type { ProfileFollowingView } from "../model/profileFollowingSession";
import { useProfileFollowing } from "../model/useProfileFollowing";

type Props = Readonly<{view: ProfileFollowingView; check: () => unknown; setFollowing: (desired: boolean) => unknown}>;
export function ProfileFollowControl({view, check, setFollowing}: Props) {
  const {t} = useV2Translation(profileFollowingMessages);
  if (["idle", "unavailable"].includes(view.phase) || (view.phase === "loading" && !view.state && !view.message)) return null;
  const ready = view.phase === "ready" || view.phase === "writing";
  const uncertain = view.phase === "uncertain";
  const checking = view.phase === "loading";
  return <div className="flex max-w-sm flex-col items-start gap-2" data-profile-follow-control>
    {ready && view.state ? <button type="button" disabled={view.phase === "writing"}
      aria-busy={view.phase === "writing"} onClick={() => setFollowing(!view.state!.following)}
      className="rounded-full border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-wait disabled:opacity-60">
      {view.phase === "writing" ? t("saving") : view.state.following ? t("unfollow") : t("follow")}
    </button> : <button type="button" disabled={checking} aria-busy={checking} onClick={() => check()}
      className="rounded-full border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-stone-800 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-wait disabled:opacity-60">
      {checking ? t("checking") : uncertain ? t("checkSaved") : t("retry")}
    </button>}
    {view.message ? <p role="status" aria-live="polite" className="text-sm leading-5 text-stone-600">{t(view.message)}</p> : null}
  </div>;
}

export default function ProfileFollowButton({identityId, profileKey}: {identityId: string; profileKey: string}) {
  return <ProfileFollowControl {...useProfileFollowing(identityId, profileKey)} />;
}
