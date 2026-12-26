import {parseAdDraftEnvelope} from "../../advertising-draft/model/protocol";
import type {AdDraftPresentation} from "../../advertising-draft/model/presentation";
import type {AdReviewDetail} from "./protocol";

/** The shared headline field is an accessibility description on a banner. */
export function reviewText(format: AdDraftPresentation["format"], fields: Readonly<{headline: string; description: string}>) {
  return format === "banner"
    ? {format, imageDescription: fields.headline} as const
    : {format, headline: fields.headline, description: fields.description} as const;
}

/** Project only at the admin HTTP boundary. Internal version and media checks
 * still compare the complete saved record, including the owner's inactive text. */
export function adminReviewDetail(detail: AdReviewDetail): AdReviewDetail {
  const {record} = detail;
  if (!record?.draft) return detail;
  const {version, presentation, fields} = parseAdDraftEnvelope(record.draft.fields);
  const text = reviewText(presentation.format, fields);
  if (text.format === "card") return detail;
  const serialized = JSON.stringify({version, fields: {...fields, headline: text.imageDescription, description: ""}, presentation});
  return {...detail, record: {...record, draft: {...record.draft, fields: serialized}}};
}
