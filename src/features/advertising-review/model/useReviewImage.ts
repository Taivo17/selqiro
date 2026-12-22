"use client";
import {useEffect, useMemo, useState} from "react";
import {AdDraftError, type AdDraftPhoto} from "../../../entities/advertising-draft/model/protocol";
import type {AdReviewDetail} from "../../../entities/advertising-review/model/protocol";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {AdvertisingReviewClient, ReviewInvalidation} from "./client";

type ImageState = Readonly<{scope: object | null; url: string | null;
  failed: boolean; paused: boolean; terminal: ReviewInvalidation["code"] | null}>;

/** One private read per validated selection or deliberate retry. Hiding the page
 * cancels that read and revokes its bytes. Visibility alone never restarts it;
 * a newly validated actor/detail may load again unless the session is blocked. */
export function useReviewImage(detail: AdReviewDetail, client: AdvertisingReviewClient,
  owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease, ready: boolean, role: "main" | "mobile" = "main",
  onInvalidated?: (failure: ReviewInvalidation) => void) {
  const source = detail.review.status === "stale" ? null
    : (role === "mobile" ? detail.record?.draft?.mobilePhoto : detail.record?.draft?.photo) ?? null;
  const id = source?.id ?? null, name = source?.name ?? "", lastModified = source?.lastModified ?? 0;
  const byteLength = source?.byteLength ?? 0, width = source?.width ?? 0, height = source?.height ?? 0, sha256 = source?.sha256 ?? "";
  // Equal descriptors from a fresh parent render do not restart a private fetch.
  const photo = useMemo<AdDraftPhoto | null>(() => id ? {id, name, type: "image/webp", lastModified,
    byteLength, width, height, sha256} : null, [id, name, lastModified, byteLength, width, height, sha256]);
  const [retry, setRetry] = useState(0);
  const actor = ready && lease.current(owner) ? lease.getActor() : null;
  const reviewId = detail.review.id, expectedVersion = detail.review.version;
  const key = JSON.stringify([reviewId, expectedVersion, detail.review.draftRevision, owner.key, owner.generation, photo, retry]);
  // Bytes belong to one effect lifetime, not just its repeated actor/version.
  // A ready -> paused -> ready cycle must not reuse an already revoked URL.
  const scope = useMemo(() => ({actor, photo, ready, owner, lease, client, reviewId, expectedVersion, key, onInvalidated}),
    [actor, photo, ready, owner, lease, client, reviewId, expectedVersion, key, onInvalidated]);
  const [state, setState] = useState<ImageState>({scope: null, url: null, failed: false, paused: false, terminal: null});
  useEffect(() => {
    const {actor, photo, ready, owner, lease, client, reviewId, expectedVersion, onInvalidated} = scope;
    if (!actor || !photo || !ready || !lease.current(owner)) return;
    const request = new AbortController();
    let live = true, objectUrl: string | null = null, decoded: HTMLImageElement | null = null;
    let blocked: ReviewInvalidation["code"] | null = null;
    const owned = () => live && lease.current(owner) && lease.getActor() === actor && !actor.signal.aborted;
    const current = () => owned() && !request.signal.aborted && document.visibilityState === "visible";
    const revoke = () => {
      if (decoded) {decoded.src = ""; decoded = null;}
      if (objectUrl) {URL.revokeObjectURL(objectUrl); objectUrl = null;}
    };
    const pause = () => {
      request.abort(); revoke();
      if (live) setState({scope, url: null, failed: false, paused: !blocked, terminal: blocked});
    };
    const visibility = () => {if (document.visibilityState !== "visible") pause();};
    const unsubscribe = lease.subscribe(() => {if (!owned()) pause();});
    actor.signal.addEventListener("abort", pause, {once: true});
    document.addEventListener("visibilitychange", visibility);
    const load = async () => {
      if (document.visibilityState !== "visible") {pause(); return;}
      try {
        const bytes = await client.photo(actor, reviewId, expectedVersion, photo, request.signal);
        if (!current()) return;
        objectUrl = URL.createObjectURL(bytes);
        decoded = new Image(); decoded.src = objectUrl;
        await decoded.decode();
        if (!current()) {revoke(); return;}
        if (decoded.naturalWidth < 1 || decoded.naturalHeight < 1) throw new Error("image_unreadable");
        setState({scope, url: objectUrl, failed: false, paused: false, terminal: null});
      } catch (error) {
        revoke();
        if (!current()) return;
        const terminal = error instanceof AdDraftError && ["conflict", "unauthorized", "refused", "context_changed"].includes(error.code)
          ? error.code as ReviewInvalidation["code"] : null;
        blocked = terminal;
        setState({scope, url: null, failed: !terminal, paused: false, terminal});
        if (terminal) onInvalidated?.({actor, reviewId, expectedVersion, code: terminal});
      }
    };
    void load();
    return () => {live = false; request.abort(); unsubscribe(); actor.signal.removeEventListener("abort", pause);
      document.removeEventListener("visibilitychange", visibility); revoke();};
  }, [scope]);
  const eligible = !!actor && !!photo && ready, bound = eligible && state.scope === scope;
  return {url: bound ? state.url : null, failed: bound && state.failed, paused: bound && state.paused,
    terminal: bound ? state.terminal : null,
    loading: eligible && (!bound || !state.url && !state.failed && !state.paused && !state.terminal),
    reload: () => {
      if (eligible && lease.current(owner) && lease.getActor() === actor && document.visibilityState === "visible"
        && !(bound && state.terminal)) setRetry(value => value + 1);
    }};
}
