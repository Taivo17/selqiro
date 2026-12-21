import "server-only";
import OpenAI from "openai";
import {AD_DRAFT_LIMITS} from "../../entities/advertising-draft/model/protocol";
import {parseAdReviewAiAnalysis, parseAdReviewAiComposition, type AD_REVIEW_AI_IMAGE_VIEWS, type AdReviewAiAnalysis, type AdReviewAiComposition,
  type AdReviewAiInput, type AdReviewAiUsage} from "../../entities/advertising-review-ai/model/protocol";
import type {AdReviewAiConfig} from "./config";
import {ANALYSIS_INSTRUCTIONS, COMPOSITION_INSTRUCTIONS, ANALYSIS_SCHEMA, COMPOSITION_SCHEMA} from "./prompts";
export type AdReviewAiImage = Readonly<{view: typeof AD_REVIEW_AI_IMAGE_VIEWS[number]; dataUrl: string}>;
const imagePrefix = "data:image/webp;base64,";
const imageSequences = ["original", "original|mobile_original", "original|desktop|mobile", "original|mobile_original|desktop|mobile"];
export type AdReviewAiProviderResult<T> = Readonly<{result: T; usage: AdReviewAiUsage}>;
export type AdReviewAiProvider = Readonly<{
  analyze: (fields: object, images: readonly AdReviewAiImage[], signal?: AbortSignal) => Promise<AdReviewAiProviderResult<AdReviewAiAnalysis>>;
  compose: (input: AdReviewAiInput, signal?: AbortSignal) => Promise<AdReviewAiProviderResult<AdReviewAiComposition>>;
}>;
export class AdReviewAiProviderError extends Error {
  constructor(readonly code: "provider_failed" | "invalid_result" | "timeout", readonly uncertain = false) {super(code); this.name = "AdReviewAiProviderError";}
}
type Client = Pick<OpenAI, "responses">;
export function createAdReviewAiProvider(config: AdReviewAiConfig, suppliedClient?: Client): AdReviewAiProvider {
  const client = suppliedClient ?? new OpenAI({apiKey: config.apiKey, baseURL: "https://api.openai.com/v1", maxRetries: 0, timeout: config.timeoutMs});
  async function generate<T>(instructions: string, input: OpenAI.Responses.ResponseInput, schema: object, name: string,
      parse: (value: unknown) => T, signal?: AbortSignal): Promise<AdReviewAiProviderResult<T>> {
    const started = Date.now();
    try {
      const response = await client.responses.create({model: config.model, instructions, input, store: false,
        ...(config.reasoningEffort ? {reasoning: {effort: config.reasoningEffort}} : {}),
        max_output_tokens: config.maximumOutputTokens, text: {format: {type: "json_schema", name, strict: true,
          schema: schema as Record<string, unknown>}}}, {signal, timeout: config.timeoutMs, maxRetries: 0});
      if (!["completed", "failed", "cancelled", "incomplete"].includes(response.status ?? ""))
        throw new AdReviewAiProviderError("provider_failed", true);
      if (signal?.aborted || response.status !== "completed" || response.error || response.incomplete_details
        || response.output.some(item => item.type === "message" && item.content.some(part => part.type === "refusal"))
        || typeof response.output_text !== "string" || response.output_text.length > 24000) throw new AdReviewAiProviderError("invalid_result");
      let result: T;
      try {result = parse(JSON.parse(response.output_text));} catch {throw new AdReviewAiProviderError("invalid_result");}
      const u = response.usage;
      if (!u || ![u.input_tokens, u.output_tokens, u.total_tokens].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000)
        || u.total_tokens !== u.input_tokens + u.output_tokens)
        throw new AdReviewAiProviderError("invalid_result");
      return {result, usage: {inputTokens: u.input_tokens, outputTokens: u.output_tokens, totalTokens: u.total_tokens,
        durationMs: Math.min(60000, Math.max(0, Date.now() - started))}};
    } catch (error) {
      if (error instanceof AdReviewAiProviderError) throw error;
      if (signal?.aborted || error instanceof OpenAI.APIConnectionTimeoutError) throw new AdReviewAiProviderError("timeout", true);
      // Transport failures and server errors can occur after billable work. They
      // must keep the durable running reservation instead of admitting a retry.
      const definiteRejection = error instanceof OpenAI.APIError && typeof error.status === "number" && [400, 401, 403, 404, 422, 429].includes(error.status);
      throw new AdReviewAiProviderError("provider_failed", !definiteRejection);
    }
  }
  return Object.freeze({
    async analyze(fields, images, signal) {
      if (images.length < 1 || images.length > 4 || !imageSequences.includes(images.map(image => image.view).join("|"))
        || JSON.stringify(fields).length > 16000
        || images.some(image => typeof image.dataUrl !== "string" || !/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(image.dataUrl)
          || image.dataUrl.length > imagePrefix.length + 4 * Math.ceil((image.view === "original" || image.view === "mobile_original" ? AD_DRAFT_LIMITS.webBytes : 1000000) / 3))
        || images.reduce((sum, image) => sum + image.dataUrl.length, 0) > 14000000)
        throw new AdReviewAiProviderError("invalid_result");
      const content: OpenAI.Responses.ResponseInputContent[] = [{type: "input_text", text: JSON.stringify({advertisement: fields})}];
      for (const image of images) content.push({type: "input_text", text: "IMAGE VIEW: " + image.view},
        {type: "input_image", image_url: image.dataUrl, detail: "high"});
      return generate(ANALYSIS_INSTRUCTIONS, [{role: "user", content}], ANALYSIS_SCHEMA, "selqiro_ad_analysis", parseAdReviewAiAnalysis, signal);
    },
    async compose(input, signal) {
      return generate(COMPOSITION_INSTRUCTIONS, [{role: "user", content: [{type: "input_text", text: JSON.stringify(input)}]}],
        COMPOSITION_SCHEMA, "selqiro_ad_reason", value => {
          const parsed = parseAdReviewAiComposition(value);
          if (parsed.reasonCode !== input.reasonCode || parsed.sourceText !== input.sourceText || parsed.sourceLanguage !== input.sourceLanguage
            || parsed.targetLanguage !== input.targetLanguage || input.sourceLanguage === input.targetLanguage && parsed.translatedText !== input.sourceText)
            throw new AdReviewAiProviderError("invalid_result");
          return parsed;
        }, signal);
    },
  });
}
