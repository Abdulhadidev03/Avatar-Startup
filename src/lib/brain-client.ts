import type { AnamClient } from "@anam-ai/js-sdk";
import { hasHindiScript, hindiToUrdu } from "@/lib/urdu-script";

export { hasHindiScript };

/**
 * A visitor's words for the screen. Urdu that speech recognition wrote in Hindi
 * script is shown in Urdu script straight away (Hindi is never shown).
 */
export function showInUrdu(text: string): string {
  return hindiToUrdu(text);
}

/** The properly spelled Urdu from the server, or the instant version if that fails. */
export async function fetchUrdu(text: string): Promise<string> {
  if (!hasHindiScript(text)) return text;
  try {
    const response = await fetch("/api/urdu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const body = await response.json();
    if (response.ok && typeof body.text === "string" && body.text && !hasHindiScript(body.text)) return body.text;
  } catch {
    // Fall through to the instant version.
  }
  return hindiToUrdu(text);
}

/**
 * Browser side of /api/brain, shared by the homepage call, the widget and the
 * dashboard test call.
 *
 * The avatar starts speaking the first words of a reply while the rest is still
 * being written, instead of waiting for the whole answer. The conversation so
 * far travels with each turn, so the server doesn't have to look it up.
 */

export type BrainMessage = { role: "user" | "assistant"; content: string };

export type BrainTurn = {
  sessionId: string;
  userText: string;
  /**
   * The conversation so far, oldest first. When the reply comes back, the new
   * visitor turn and the reply are added to this array for the next turn.
   */
  history?: BrainMessage[];
  personaName?: string;
  liveContext?: unknown;
  recentEvents?: unknown;
};

type TalkStream = ReturnType<AnamClient["createTalkMessageStream"]>;

const BRAIN_URL = "/api/brain";
const MAX_HISTORY_MESSAGES = 30;

/**
 * Call this as soon as a conversation's session exists. It wakes the reply
 * server and loads the agent while the video is still connecting, so the
 * first answer doesn't pay for a cold start.
 */
export function warmBrain(sessionId: string) {
  void fetch(BRAIN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, warmup: true }),
  }).catch(() => undefined);
}

export function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * What a visitor sees when a live call can't start. Anam's account messages
 * ("Usage limit reached, please upgrade your plan") are for us, not visitors.
 */
export function callStartError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  if (/limit|plan|minutes|spend cap|concurrency/i.test(message)) {
    return "Our avatars are taking a short break. Please try again a little later.";
  }
  return message || fallback;
}

const latency = { on: false, checked: false, turnStartedAt: 0, seen: new Set<string>() };

/**
 * Per-turn timings in the browser console, to check speed on the live site.
 * Add ?latency to the page URL to turn it on. A stage that starts a turn
 * resets the clock; every other stage is logged once per turn.
 */
export function markLatency(stage: string, startsTurn = false) {
  if (typeof window === "undefined") return;
  if (!latency.checked) {
    latency.checked = true;
    latency.on = new URLSearchParams(window.location.search).has("latency");
  }
  if (!latency.on) return;
  const now = performance.now();
  if (startsTurn) {
    latency.turnStartedAt = now;
    latency.seen.clear();
    console.info(`[latency] ${stage}`);
    return;
  }
  if (!latency.turnStartedAt || latency.seen.has(stage)) return;
  latency.seen.add(stage);
  console.info(`[latency] ${stage}: ${Math.round(now - latency.turnStartedAt)} ms`);
}

// The talk stream of the latest reply, so ?latency times that reply's speech
// and not the end of the previous one.
let latestReplyTalkId: string | null = null;

/** For ?latency: pass every MESSAGE_STREAM_EVENT_RECEIVED event from the avatar. */
export function markAvatarSpeech(event: { role: unknown; correlationId?: string }) {
  if (String(event.role) !== "persona" || !latestReplyTalkId) return;
  // Anam sends the reply's id back wrapped, as "external::<id>::<uuid>".
  if (!(event.correlationId ?? "").split("::").includes(latestReplyTalkId)) return;
  markLatency("avatar started speaking");
}

// Acknowledgements the avatar can say the moment a visitor stops talking. Each
// ends a sentence, so the voice starts at once instead of waiting for more text.
const QUESTION_OPENERS = ["Sure.", "Good question.", "Mm-hmm.", "Okay."];
const STATEMENT_OPENERS = ["Got it.", "Okay.", "Mm-hmm.", "I see."];
let lastOpener = "";

/**
 * A short, natural acknowledgement that fits what the visitor said, varied so it
 * doesn't repeat. Spoken straight away, it makes the avatar answer within about
 * a second while the AI is still writing the rest.
 */
export function pickOpener(userText: string): string {
  const text = userText.trim().toLowerCase();
  // Anam marks speech it couldn't make out as "**Inaudible**": let the reply ask again.
  if (!text || text.includes("inaudible")) return "";
  let choices: string[];
  if (/[؀-ۿऀ-ॿ]/.test(userText)) {
    choices = ["Mm-hmm.", "Okay."]; // Urdu or Hindi: keep it language-neutral
  } else if (/^(hi|hello|hey|salam|assalam|aoa|good (morning|afternoon|evening))\b/.test(text)) {
    choices = ["Hi!", "Hello!"];
  } else if (/\b(thanks|thank you|shukriya|jazakallah)\b/.test(text)) {
    choices = ["Of course!", "My pleasure!"];
  } else if (
    /\?\s*$/.test(text) ||
    /^(what|how|why|when|where|who|which|can|could|do|does|did|is|are|will|would|should|may|tell me)\b/.test(text)
  ) {
    choices = QUESTION_OPENERS;
  } else {
    choices = STATEMENT_OPENERS;
  }
  const fresh = choices.filter((choice) => choice !== lastOpener);
  const pick = fresh[Math.floor(Math.random() * fresh.length)] ?? choices[0];
  lastOpener = pick;
  return pick;
}

const LOST_REPLY = "Sorry, I lost that for a second. Could you say it again?";

/**
 * Gets the reply to one visitor turn. If the avatar is live it speaks the reply
 * as it arrives. With `opener`, the avatar says that acknowledgement first,
 * before the AI has written anything, and the reply carries on after it.
 * Returns what the avatar said. Throws on failure, and with an AbortError when
 * `signal` cancels it (for example, a newer turn replaced it).
 */
export async function speakBrainReply(
  turn: BrainTurn,
  options: { avatar?: AnamClient | null; signal?: AbortSignal; opener?: string | null } = {},
): Promise<string> {
  const { history, ...request } = turn;
  const avatar = options.avatar?.isStreaming() ? options.avatar : null;
  const opener = avatar && options.opener ? options.opener.trim() : "";

  let talk: TalkStream | null = null;
  if (avatar && opener) {
    talk = openTalk(avatar);
    await talk.streamMessageChunk(`${opener} `, false).catch(() => undefined);
    markLatency("acknowledgement sent");
  }

  // If the reply fails after the acknowledgement, the avatar must not go quiet.
  const recover = async () => {
    if (!talk?.isActive()) return;
    if (options.signal?.aborted) avatar?.interruptPersona();
    else await talk.streamMessageChunk(LOST_REPLY, true).catch(() => undefined);
  };

  let response: Response;
  try {
    response = await fetch(BRAIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...request,
        history: history?.slice(-MAX_HISTORY_MESSAGES),
        ...(opener ? { opener } : {}),
        stream: true,
      }),
      signal: options.signal,
    });
  } catch (error) {
    await recover();
    throw error;
  }

  if (!response.ok) {
    await recover();
    const body = await response.json().catch(() => ({}));
    throw new Error(
      typeof body.error === "string" ? body.error : "That answer didn't come through. Please try again.",
    );
  }

  let reply: string;
  if (!response.body || response.headers.get("content-type")?.includes("application/json")) {
    // A server without streaming sends the whole reply at once.
    const body = await response.json().catch(() => ({}));
    reply = String(body.replyText ?? "").trim();
    markLatency("first words from the AI");
    if (reply && talk?.isActive()) await talk.streamMessageChunk(reply, true).catch(() => undefined);
    else if (reply && avatar && !talk) await avatar.talk(reply);
  } else {
    reply = (await speakAsItArrives(response.body, avatar, options.signal, talk)).trim();
  }

  // What the avatar said, in Urdu script if the model slipped into Hindi script.
  const said = hindiToUrdu(opener && reply ? `${opener} ${reply}` : reply);
  if (said && history) {
    history.push({ role: "user", content: hindiToUrdu(turn.userText) }, { role: "assistant", content: said });
  }
  return said;
}

function openTalk(avatar: AnamClient): TalkStream {
  const talk = avatar.createTalkMessageStream();
  latestReplyTalkId = talk.getCorrelationId();
  return talk;
}

async function speakAsItArrives(
  body: ReadableStream<Uint8Array>,
  avatar: AnamClient | null,
  signal?: AbortSignal,
  existingTalk: TalkStream | null = null,
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let talk: TalkStream | null = existingTalk;
  let text = "";
  let cutIn = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      const chunk = done ? decoder.decode() : decoder.decode(value, { stream: true });
      if (chunk) {
        if (!text) markLatency("first words from the AI");
        text += chunk;
        if (avatar) {
          talk ??= openTalk(avatar);
          try {
            if (talk.isActive()) await talk.streamMessageChunk(chunk, false);
            else cutIn = true;
          } catch {
            cutIn = true;
          }
          // The visitor started talking over the avatar: stop the rest.
          if (cutIn) break;
        }
      }
      if (done) break;
    }
  } finally {
    if (cutIn || signal?.aborted) await reader.cancel().catch(() => undefined);
    if (talk?.isActive()) {
      if (signal?.aborted) avatar?.interruptPersona();
      else await talk.endMessage().catch(() => undefined);
    }
  }
  return text;
}
