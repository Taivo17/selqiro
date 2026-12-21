import {adDraftFail, adDraftRecord, adDraftUuid} from "../../advertising-draft/model/protocol";
import {parseAdReviewReasonBundle} from "../../advertising-review/model/languages";
import {AD_REVIEW_AI_ERRORS, AD_REVIEW_AI_POLICY_CODES, AD_REVIEW_AI_REASON_CODES, AD_REVIEW_AI_FINDING_VIEWS,
  type AdReviewAiAnalysis, type AdReviewAiComposition, type AdReviewAiFinding, type AdReviewAiJob,
  type AdReviewAiRead, type AdReviewAiStoredRead, type AdReviewAiClaim} from "./protocol";
const fail = () => adDraftFail("outcome_unknown");
const text = (v: unknown, max: number, min = 0): v is string => typeof v === "string" && v.length >= min && v.length <= max
  && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
const stamp = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= 8640000000000000;
export function parseAdReviewAiAnalysis(value: unknown): AdReviewAiAnalysis {
  const r = adDraftRecord(value, ["languageCodes", "extractedText", "translationEt", "summaryEt", "verdict", "findings", "uncertaintiesEt"], "outcome_unknown");
  if (!Array.isArray(r.languageCodes) || r.languageCodes.length < 1 || r.languageCodes.length > 5
    || r.languageCodes.some(v => typeof v !== "string" || !/^[a-z]{2,3}(-[A-Z]{2})?$/.test(v))
    || new Set(r.languageCodes).size !== r.languageCodes.length || !text(r.extractedText, 6000) || !text(r.translationEt, 6000)
    || !text(r.summaryEt, 1200, 1) || typeof r.verdict !== "string" || !["no_issues", "attention", "incomplete"].includes(r.verdict)
    || !Array.isArray(r.findings) || r.findings.length > 8 || !Array.isArray(r.uncertaintiesEt) || r.uncertaintiesEt.length > 8
    || r.uncertaintiesEt.some(v => !text(v, 300, 1)) || r.verdict === "no_issues" && r.findings.length > 0
    || r.verdict === "attention" && r.findings.length === 0 || r.verdict === "incomplete" && r.uncertaintiesEt.length === 0) return fail();
  const findings = r.findings.map(value => {
    const f = adDraftRecord(value, ["code", "view", "evidence", "explanationEt", "suggestionEt"], "outcome_unknown");
    if (!(AD_REVIEW_AI_POLICY_CODES as readonly unknown[]).includes(f.code) || !(AD_REVIEW_AI_FINDING_VIEWS as readonly unknown[]).includes(f.view)
      || !text(f.evidence, 400, 1) || !text(f.explanationEt, 600, 1) || !text(f.suggestionEt, 600)) return fail();
    return Object.freeze({code: f.code, view: f.view, evidence: f.evidence, explanationEt: f.explanationEt, suggestionEt: f.suggestionEt}) as AdReviewAiFinding;
  });
  return Object.freeze({languageCodes: Object.freeze([...r.languageCodes]), extractedText: r.extractedText, translationEt: r.translationEt,
    summaryEt: r.summaryEt, verdict: r.verdict, findings: Object.freeze(findings),
    uncertaintiesEt: Object.freeze([...r.uncertaintiesEt])}) as AdReviewAiAnalysis;
}
export function parseAdReviewAiComposition(value: unknown): AdReviewAiComposition {
  const r = adDraftRecord(value, ["reasonCode", "sourceText", "sourceLanguage", "translatedText", "targetLanguage"], "outcome_unknown");
  if (!(AD_REVIEW_AI_REASON_CODES as readonly unknown[]).includes(r.reasonCode) || r.sourceLanguage !== "et" && r.sourceLanguage !== "en") return fail();
  const {reasonCode, ...rest} = r;
  const bundle = parseAdReviewReasonBundle(rest, "outcome_unknown");
  if (!bundle) return fail();
  return Object.freeze({...bundle, reasonCode}) as AdReviewAiComposition;
}
export function parseAdReviewAiJob(value: unknown): AdReviewAiJob {
  const r = adDraftRecord(value, ["id", "kind", "reviewId", "reviewVersion", "state", "createdAt", "finishedAt", "policyVersion", "model", "result", "error"], "outcome_unknown");
  if (![r.id, r.reviewId, r.reviewVersion].every(adDraftUuid) || r.kind !== "analysis" && r.kind !== "composition"
    || typeof r.state !== "string" || !["running", "completed", "failed", "stale"].includes(r.state) || !stamp(r.createdAt)
    || !text(r.policyVersion, 100, 1) || !/^[a-zA-Z0-9._-]{1,100}$/.test(String(r.policyVersion))
    || !text(r.model, 100, 1) || !/^[a-zA-Z0-9._-]{1,100}$/.test(String(r.model))
    || r.finishedAt !== null && (!stamp(r.finishedAt) || r.finishedAt < r.createdAt)
    || r.error !== null && !(AD_REVIEW_AI_ERRORS as readonly unknown[]).includes(r.error)) return fail();
  if (r.state === "running" && (r.finishedAt !== null || r.result !== null || r.error !== null)
    || r.state === "completed" && (r.finishedAt === null || r.result === null || r.error !== null)
    || ["failed", "stale"].includes(String(r.state)) && (r.result !== null || r.error === null
      || r.finishedAt === null && !(r.state === "failed" && r.error === "interrupted"))) return fail();
  const result = r.result === null ? null : r.kind === "analysis" ? parseAdReviewAiAnalysis(r.result) : parseAdReviewAiComposition(r.result);
  return Object.freeze({...r, result}) as AdReviewAiJob;
}
export function parseAdReviewAiStoredRead(value: unknown): AdReviewAiStoredRead {
  const r = adDraftRecord(value, ["reviewId", "reviewVersion", "analysis", "composition"], "outcome_unknown");
  if (!adDraftUuid(r.reviewId) || !adDraftUuid(r.reviewVersion)) return fail();
  const analysis = r.analysis === null ? null : parseAdReviewAiJob(r.analysis);
  const composition = r.composition === null ? null : parseAdReviewAiJob(r.composition);
  if (analysis && (analysis.kind !== "analysis" || analysis.reviewId !== r.reviewId || analysis.reviewVersion !== r.reviewVersion)
    || composition && (composition.kind !== "composition" || composition.reviewId !== r.reviewId || composition.reviewVersion !== r.reviewVersion)) return fail();
  return Object.freeze({reviewId: r.reviewId, reviewVersion: r.reviewVersion, analysis, composition});
}
export function parseAdReviewAiRead(value: unknown): AdReviewAiRead {
  const r = adDraftRecord(value, ["configured", "reviewId", "reviewVersion", "analysis", "composition"], "outcome_unknown");
  if (typeof r.configured !== "boolean") return fail();
  const {configured, ...rest} = r;
  return Object.freeze({...parseAdReviewAiStoredRead(rest), configured});
}
export function parseAdReviewAiClaim(value: unknown): AdReviewAiClaim {
  const r = adDraftRecord(value, ["outcome", "job"], "outcome_unknown");
  if (typeof r.outcome !== "string" || !["claimed", "existing", "limited"].includes(r.outcome)) return fail();
  const job = r.job === null ? null : parseAdReviewAiJob(r.job);
  if (r.outcome === "claimed" && (!job || job.state !== "running") || r.outcome === "existing" && !job) return fail();
  return Object.freeze({outcome: r.outcome, job}) as AdReviewAiClaim;
}
