"use client";
import {useEffect, useState} from "react";
import type {AdReviewDetail} from "../../../entities/advertising-review/model/protocol";
import type {AdvertisingDraftOwner, AdvertisingDraftOwnerLease} from "../../advertising-draft/model/ownerLease";
import type {AdvertisingReviewClient} from "./client";

/** A short-lived local URL for verified private bytes. It is revoked whenever
 * the reviewed version, account or permission context changes. */
export function useReviewImage(detail: AdReviewDetail, client: AdvertisingReviewClient,
  owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease, ready: boolean, role: "main" | "mobile" = "main") {
  const photo = (role === "mobile" ? detail.record?.draft?.mobilePhoto : detail.record?.draft?.photo) ?? null;
  const [retry, setRetry] = useState(0);
  const actor = ready && lease.current(owner) ? lease.getActor() : null;
  const key = `${detail.review.id}:${detail.review.version}:${photo?.id ?? "none"}:${actor?.generation ?? "waiting"}:${retry}`;
  const [state, setState] = useState<{key: string; url: string | null; failed: boolean}>({key: "", url: null, failed: false});
  useEffect(() => {
    if (!actor || !photo || !ready || !lease.current(owner)) return;
    let live = true, objectUrl: string | null = null;
    const current = () => live && lease.current(owner) && lease.getActor() === actor && !actor.signal.aborted;
    void client.photo(actor, detail.review.id, detail.review.version, photo).then(async bytes => {
      if (!current()) return;
      objectUrl = URL.createObjectURL(bytes);
      const decoded = new Image(); decoded.src = objectUrl;
      await decoded.decode();
      if (decoded.naturalWidth < 1 || decoded.naturalHeight < 1) throw new Error("image_unreadable");
      if (!current()) {URL.revokeObjectURL(objectUrl); objectUrl = null; return;}
      setState({key, url: objectUrl, failed: false});
    }).catch(() => {
      if (objectUrl) {URL.revokeObjectURL(objectUrl); objectUrl = null;}
      if (current()) setState({key, url: null, failed: true});
    });
    return () => {live = false; if (objectUrl) URL.revokeObjectURL(objectUrl);};
  }, [actor, photo, ready, owner, lease, client, detail.review.id, detail.review.version, key]);
  const bound = state.key === key && !!actor && !!photo && ready;
  return {url: bound ? state.url : null, failed: bound && state.failed,
    loading: !!photo && (!bound || !state.url && !state.failed), reload: () => setRetry(value => value + 1)};
}
