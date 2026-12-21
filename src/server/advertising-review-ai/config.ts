import "server-only";
export type AdReviewAiConfig = Readonly<{apiKey: string; model: string; timeoutMs: number; maximumOutputTokens: number;
  reasoningEffort?: "none" | "low"}>;
/** Deliberate internal feature switch. No NEXT_PUBLIC key, fallback provider,
 * arbitrary endpoint or activation of the closed customer AI routes. */
export function adReviewAiConfig(environment: Record<string, string | undefined> = process.env): AdReviewAiConfig | null {
  const apiKey = environment.OPENAI_API_KEY, model = environment.SELQIRO_AD_REVIEW_AI_MODEL;
  const effort = environment.SELQIRO_AD_REVIEW_AI_REASONING_EFFORT;
  if (environment.SELQIRO_AD_REVIEW_AI_ENABLED !== "true" || !apiKey || apiKey.length < 16 || apiKey.length > 1024
    || /\s/.test(apiKey) || !model || !/^gpt-[A-Za-z0-9._-]{1,90}$/.test(model)
    || effort !== undefined && effort !== "none" && effort !== "low") return null;
  return Object.freeze({apiKey, model, timeoutMs: 28000, maximumOutputTokens: 4096,
    ...(effort ? {reasoningEffort: effort} : {})});
}
