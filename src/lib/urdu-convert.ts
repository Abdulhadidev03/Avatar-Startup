import {
  openai,
  OPENAI_VOICE_MODEL,
  OPENAI_VOICE_REASONING_EFFORT,
  OPENAI_VOICE_SERVICE_TIER,
} from "@/lib/openai";
import { hasHindiScript, hindiToUrdu } from "@/lib/urdu-script";

// Server only. The properly spelled Urdu for text that arrived in Hindi script
// (see urdu-script.ts for why). Falls back to the letter-by-letter version.

const URDU_PROMPT = `You rewrite text from Hindi (Devanagari) script into Urdu script. The speaker is Pakistani and was speaking Urdu; a speech recogniser wrote it down in Devanagari. Write the same words in standard Urdu script with correct Urdu spelling (for example قیمت، ضرورت، صاحب، شکریہ، روحانہ). Do not translate, answer, explain or add anything. Keep words already written in Latin letters, numbers and names as they are. Reply with the rewritten text only.`;

export async function toUrdu(text: string): Promise<string> {
  if (!hasHindiScript(text)) return text;
  try {
    const response = await openai.chat.completions.create({
      model: OPENAI_VOICE_MODEL,
      reasoning_effort: OPENAI_VOICE_REASONING_EFFORT,
      service_tier: OPENAI_VOICE_SERVICE_TIER,
      max_completion_tokens: 400,
      messages: [
        { role: "system", content: URDU_PROMPT },
        { role: "user", content: text.slice(0, 1000) },
      ],
    });
    const urdu = response.choices[0]?.message?.content?.trim();
    if (urdu && !hasHindiScript(urdu)) return urdu;
  } catch (error) {
    console.error("Urdu conversion failed:", error instanceof Error ? error.message : error);
  }
  return hindiToUrdu(text);
}
