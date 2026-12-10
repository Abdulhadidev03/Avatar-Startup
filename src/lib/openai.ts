import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/** GPT-5.6 Terra = balanced quality/cost. Use gpt-5.6-luna for cheaper/faster voice. */
export const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-5.6-terra";

/**
 * Live avatar replies. In December 2026 tests gpt-6-luna wrote its first
 * sentence in 0.86 s against 1.28 s for gpt-5.6-terra, with equally good
 * answers. Set OPENAI_VOICE_MODEL to switch back.
 */
export const OPENAI_VOICE_MODEL = process.env.OPENAI_VOICE_MODEL ?? "gpt-6-luna";

type ReasoningEffort = "none" | "low" | "medium" | "high" | "xhigh" | "max";

/** For background work (ingest, analysis), where a slower, more careful answer is fine. */
export const OPENAI_REASONING_EFFORT = (process.env.OPENAI_REASONING_EFFORT ??
  "low") as ReasoningEffort;

/**
 * For live avatar replies. "none" starts the first words about twice as fast
 * as "low", and a 1–3 sentence spoken answer doesn't need reasoning.
 */
export const OPENAI_VOICE_REASONING_EFFORT = (process.env.OPENAI_VOICE_REASONING_EFFORT ??
  "none") as ReasoningEffort;

/**
 * Live avatar replies use OpenAI's priority processing: the first words come
 * about 0.3 s sooner and more steadily, for a higher price per token. Set
 * OPENAI_VOICE_SERVICE_TIER=default to switch it off.
 */
export const OPENAI_VOICE_SERVICE_TIER = (process.env.OPENAI_VOICE_SERVICE_TIER ??
  "priority") as "auto" | "default" | "flex" | "priority";
