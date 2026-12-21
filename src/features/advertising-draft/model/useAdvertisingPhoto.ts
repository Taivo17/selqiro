"use client";
import { useEffect, useRef, useState } from "react";
import { prepareAdvertisingPhoto } from "./prepareAdvertisingPhoto";
import { readSelectedImageInfo } from "../../../shared/media/localImageHeader";
import { EDITABLE_DRAFT_LIMITS, type EditableDraftPhoto } from "../../../shared/drafts/editableDraftStore";
import type { AdvertisingDraftSession } from "./draftSession";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease, AdvertisingPhotoPermission } from "./ownerLease";

export function useAdvertisingPhoto(session: AdvertisingDraftSession, photo: EditableDraftPhoto | null,
  owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease, role: "main" | "mobile" = "main") {
  const [preview, setPreview] = useState<{photo: EditableDraftPhoto; url: string} | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(false);
  const sequence = useRef(0), controller = useRef<AbortController | null>(null);
  const permission = useRef<AdvertisingPhotoPermission | null>(null);
  useEffect(() => {
    if (!photo) return;
    let active = true;
    const url = URL.createObjectURL(photo.bytes);
    queueMicrotask(() => {if (active) setPreview({photo, url});});
    return () => {active = false; URL.revokeObjectURL(url);};
  }, [photo]);
  useEffect(() => () => {sequence.current += 1; controller.current?.abort();}, []);
  function captureSelection() {permission.current = lease.captureSelection(owner);}
  async function select(file: File | undefined) {
    if (!file) return;
    const allowed = permission.current ?? lease.captureSelection(owner); permission.current = null;
    if (!allowed || allowed() === "revoked") return;
    const version = ++sequence.current; controller.current?.abort();
    const abort = new AbortController(); controller.current = abort;
    setProcessing(true); setError(false);
    const current = () => version === sequence.current && !abort.signal.aborted && lease.current(owner) && allowed() !== "revoked";
    try {
      if (file.size < 1 || file.size > EDITABLE_DRAFT_LIMITS.photoBytes
        || (file.type && !["image/jpeg", "image/png", "image/webp"].includes(file.type))) throw new Error("image_rejected");
      const bytes = await prepareAdvertisingPhoto(file, abort.signal);
      const info = await readSelectedImageInfo(bytes, () => {if (!current()) throw new Error("aborted");});
      if (!current()) return;
      const selected = Object.freeze({id: crypto.randomUUID(), name: file.name.slice(0, 1024), type: info.mime,
        lastModified: Number.isSafeInteger(file.lastModified) && file.lastModified >= 0 ? file.lastModified : Date.now(),
        bytes: new Blob([bytes], {type: info.mime})});
      if (role === "mobile") session.setMobilePhoto(selected); else session.setPhoto(selected);
      setProcessing(false);
    } catch {if (current()) {setError(true); setProcessing(false);}}
  }
  function remove() {
    sequence.current += 1; controller.current?.abort();
    setProcessing(false); setError(false);
    if (role === "mobile") session.setMobilePhoto(null); else session.setPhoto(null);
  }
  const imageUrl = photo && preview?.photo === photo ? preview.url : null;
  return {imageUrl, processing, error, captureSelection, select, remove};
}
