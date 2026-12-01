import { clearOfferLocation, restoredOfferLocationDraft, selectOfferLocation, selectedOfferLocation,
  validOfferLocationDraft, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import type { SelectedLocation } from "../../../entities/location/model/location";
import type { JobContent, JobIntent } from "../../../entities/job/model/types";
import type { JobForm } from "./jobForm";

/** A restored action owns its original place, even when it has no confirmed point. */
export function restoreJobLocationDraft(saved: SelectedLocation | null, content: JobContent | undefined,
  pending: JobIntent | null): OfferLocationDraft {
  const chosen = pending?.operation === "save" ? pending.input.content : content;
  const draft = restoredOfferLocationDraft(saved, {country: chosen?.countryCode ?? "", countryCode: chosen?.countryCode ?? null,
    city: chosen?.city ?? chosen?.locationLabel ?? ""});
  const command = pending?.operation === "save" ? pending.input.location : undefined;
  return command?.action === "select" ? selectOfferLocation(draft, command.selection)
    : command?.action === "clear" ? clearOfferLocation(draft) : draft;
}
/** The canonical point supplies only coarse offer text. Exact business addresses never enter this path. */
export function jobFormWithLocation(form: JobForm, draft: OfferLocationDraft): JobForm {
  if (!validOfferLocationDraft(draft)) throw new Error("job_location_unconfirmed");
  if (draft.mode === "keep") return form;
  const point = selectedOfferLocation(draft);
  return {...form, countryCode: point?.country_code ?? "", city: point?.place_name ?? "", locationLabel: ""};
}
