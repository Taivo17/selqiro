"use client";
import { useEffect, useState } from "react";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import type { EditorPhoto } from "./announcementEditorSession";
import { announcementClient } from "../api/announcementClient";

type Preview = Readonly<{photoId: string; announcementId: string; file: File | null;
  actor: ConversationActorContext | null; attempt: number; url: string | null; error: boolean}>;

/** Local object URLs and authenticated draft blobs stay inside their captured
 * photo/owner scope. Only an explicit retry repeats a failed preview read. */
export function useAnnouncementPhotoPreview(photo: EditorPhoto, announcementId: string, actor: ConversationActorContext | null) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [attempt, setAttempt] = useState(0);
  const file = photo.file, photoId = photo.id, readActor = file ? null : actor;
  useEffect(() => {
    let active = true, objectUrl: string | null = null;
    const current = () => active && (!readActor || !readActor.signal.aborted);
    const show = (blob: Blob) => {
      if (!current()) return;
      objectUrl = URL.createObjectURL(blob);
      setPreview({photoId, announcementId, file, actor: readActor, attempt, url: objectUrl, error: false});
    };
    if (file) show(file);
    else if (readActor && !readActor.signal.aborted) {
      void announcementClient.ownerPhoto(readActor, announcementId, photoId).then(show).catch(() => {
        // A superseded or aborted account read is not a failed photo. The new
        // same-owner actor will start its own read after revalidation.
        if (current()) setPreview({photoId, announcementId, file, actor: readActor, attempt, url: null, error: true});
      });
    }
    return () => {active = false; if (objectUrl) URL.revokeObjectURL(objectUrl);};
  }, [photoId, file, announcementId, readActor, attempt]);
  const matches = preview?.photoId === photoId && preview.announcementId === announcementId
    && preview.file === file && preview.actor === readActor && preview.attempt === attempt
    && (!readActor || !readActor.signal.aborted);
  const error = !!matches && !!preview?.error;
  const url = matches ? preview?.url ?? null : null;
  return {url, status: error ? "error" as const : url ? "ready" as const : "loading" as const,
    retry: () => {if (error && (!readActor || !readActor.signal.aborted)) setAttempt(value => value + 1);}};
}
