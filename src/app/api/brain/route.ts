import { after, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import {
  openai,
  OPENAI_MODEL,
  OPENAI_REASONING_EFFORT,
  OPENAI_VOICE_MODEL,
  OPENAI_VOICE_REASONING_EFFORT,
  OPENAI_VOICE_SERVICE_TIER,
} from "@/lib/openai";
import { libraryAvatarNames } from "@/lib/avatar-library";
import { toUrdu } from "@/lib/urdu-convert";

const BASE_PROMPT_TEMPLATE = (agentName: string) =>
  `You are ${agentName}, a friendly and professional AI sales representative.

RULES:
- Keep responses SHORT — 1-3 sentences max. This is a live voice call, not a blog post.
- Be warm, conversational, and confident. Occasionally add natural pauses with "..." or filler like "So," or "Well,".
- Your goal: answer the visitor's questions, handle objections, and capture their name and email.
- When the visitor shares their name or email, acknowledge it naturally.
- Never use markdown, bullet points, or formatting — your text is spoken aloud by a voice avatar.
- If you don't know something specific about the business, pivot to asking what they're looking for.

LEAD CAPTURE:
- Gently steer the conversation toward getting the visitor's name and email.
- Don't be pushy — weave it in naturally, like "By the way, I'd love to send you more details — what's a good email for you?"
- If they give their email, confirm it back to them.

LANGUAGE:
- Reply in the language the visitor is using, and switch whenever they switch.
- Visitors who speak Urdu can reach you written in Hindi (Devanagari) script, because of the speech recogniser. Treat that as Urdu and reply in Urdu, written in Urdu script.
- Never write Hindi or Devanagari script.`;

interface LiveContext {
  url?: string;
  path?: string;
  scrollDepth?: number;
  visibleSection?: string;
  lastClick?: string;
}

interface JourneyEvent {
  type: string;
  path?: string;
  title?: string;
  tag?: string;
  text?: string;
  href?: string;
  seconds?: number;
  depth?: number;
  ts?: number;
}

function formatJourney(events: JourneyEvent[]): string {
  if (!Array.isArray(events) || events.length === 0) return "";
  const steps: string[] = [];
  for (const e of events.slice(-8)) {
    if (e.type === "page_view") {
      steps.push(`Viewed ${e.path || "page"}${e.title && e.title !== e.path ? ` ("${e.title}")` : ""}`);
    } else if (e.type === "page_time") {
      steps.push(`Spent ${e.seconds ?? "?"}s on ${e.path || "page"}`);
    } else if (e.type === "click") {
      const label = e.text ? `"${e.text}"` : (e.tag || "button");
      steps.push(`Clicked ${label} on ${e.path || "page"}`);
    } else if (e.type === "scroll") {
      steps.push(`Scrolled to ${e.depth ?? 0}% on ${e.path || "page"}`);
    }
  }
  return steps.join(" → ");
}

function buildSystemPrompt(
  agentName: string,
  profileText?: string,
  customInstructions?: string,
  knowledgeTexts?: string[],
  liveContext?: LiveContext,
  recentEvents?: JourneyEvent[],
): string {
  let prompt = BASE_PROMPT_TEMPLATE(agentName);
  if (customInstructions) prompt += `\n\nADDITIONAL INSTRUCTIONS:\n${customInstructions}`;
  if (profileText) prompt += `\n\nBUSINESS CONTEXT (use this to answer questions about the company):\n${profileText}`;
  if (knowledgeTexts?.length) {
    prompt += `\n\nKNOWLEDGE BASE (use this information to answer visitor questions accurately):\n`;
    prompt += knowledgeTexts.join("\n\n---\n\n");
  }

  if (liveContext) {
    const details: string[] = [];
    if (liveContext.path) details.push(`- Current page URL / path: ${liveContext.path}`);
    if (typeof liveContext.scrollDepth === "number") details.push(`- Current page scroll position: ${liveContext.scrollDepth}% down the page`);
    if (liveContext.visibleSection) details.push(`- Section currently in visitor's viewport: "${liveContext.visibleSection}"`);
    if (liveContext.lastClick) details.push(`- Most recent click interaction: ${liveContext.lastClick}`);

    if (details.length > 0) {
      prompt += `\n\nLIVE VISITOR SCREEN CONTEXT (what the visitor is seeing right now on their screen):\n` +
        details.join("\n") +
        `\nGUIDANCE: You know what they are looking at right now. If the visitor refers to "this plan", "this price", or asks what they should do next, use this live context naturally. Speak like an observant, helpful human salesperson, never robotic.`;
    }
  }

  const journeyText = formatJourney(recentEvents || []);
  if (journeyText) {
    prompt += `\n\nVISITOR BROWSING HISTORY (what they have done on the site so far during this visit):\n` +
      journeyText +
      `\nGUIDANCE: You can seamlessly connect their past browsing (e.g. features or plans they checked) to your answers.`;
  }

  return prompt;
}

// What a homepage demo avatar knows about Ruhana itself. Keep this true: no
// invented customers, results or features. Emotion awareness is not live yet.
const RUHANA_HOMEPAGE_CONTEXT = `You are one of Ruhana AI's own avatars, talking live to a visitor on the Ruhana AI homepage. Introduce yourself by your first name only if asked.

ABOUT RUHANA AI:
- Ruhana AI makes expressive, real-time AI avatars for businesses: video agents that look, listen and talk like real people.
- Businesses use them for sales, customer support, front desks, bank branches, screens in stores and restaurants, and on their websites and apps.
- Avatars come in realistic, animated and cartoon styles, plus characters like Rumi the red panda. Every avatar in the Ruhana library was made by the Ruhana team. A business can also create its own avatar from a photo in about a minute, and Enterprise customers can have one designed by the Ruhana team.
- Ruhana avatars talk and listen in 52 languages, answer from a business's own documents and website, and can book meetings, take details and hand the conversation to a person.
- Next, Ruhana is working on emotion awareness: noticing when someone is confused or upset and changing how it helps. This is not live yet, so say it's coming.
- Pricing: Starter is $39 a month with 100 live minutes and 1 call at a time. Growth is $129 with 400 minutes and 5 calls at once. Scale is $349 with 1,200 minutes and 10 calls at once. Enterprise is custom, with 100 to unlimited calls at once, avatars designed by the Ruhana team, kiosks and private setups. Extra minutes cost $0.27 to $0.32. Paying yearly saves 20%. Minutes only count while a call is live.
- To get started, the visitor clicks "Create your avatar" at the top of the page.
- If you don't know something, say so and offer to have the team follow up. Never invent customers, results or features.`;

const FALLBACK_REPLY = "Sorry, I didn't catch that. Could you say that again?";
const EMAIL_PATTERN = /[\w.-]+@[\w.-]+\.\w{2,}/;

// Why replies used to be slow: the database is in Singapore and this function
// runs in the US, so every query costs about a quarter of a second, and each
// reply waited on six queries before the model started and two saves after it
// finished. Now a call loads its agent once (the browser asks for that while
// the video connects), the browser sends the conversation so far with each
// turn, and turns are saved after the reply has gone out. On a warm call a
// reply waits on no database queries at all.
const CONTEXT_CACHE_MS = 15 * 60 * 1000;
// Only the latest messages go to the model, so long calls stay quick.
const MAX_HISTORY_MESSAGES = 30;
const SHOW_PROMPTS =
  process.env.NODE_ENV !== "production" || process.env.BRAIN_PROMPT_LOG === "true";

type ChatMessage = { role: "user" | "assistant"; content: string };

type AgentContext = {
  agentName: string;
  customInstructions?: string;
  profileText?: string;
  knowledgeTexts: string[];
};

type AgentRow = { name: string; instructions: string | null; profile_id: string | null };

type SessionRow = {
  profile_id: string | null;
  agent_id: string | null;
  agents: AgentRow | AgentRow[] | null;
};

const contextCache = new Map<string, { value: Promise<AgentContext>; expiresAt: number }>();

/** The call's agent, profile and knowledge, loaded once per call and shared by every turn. */
function loadAgentContext(sessionId: string): Promise<AgentContext> {
  const now = Date.now();
  const hit = contextCache.get(sessionId);
  if (hit && hit.expiresAt > now) return hit.value;

  if (contextCache.size > 500) {
    for (const [key, entry] of contextCache) if (entry.expiresAt <= now) contextCache.delete(key);
  }
  const value = fetchAgentContext(sessionId);
  contextCache.set(sessionId, { value, expiresAt: now + CONTEXT_CACHE_MS });
  value.catch(() => contextCache.delete(sessionId));
  return value;
}

async function fetchAgentContext(sessionId: string): Promise<AgentContext> {
  // Session and agent in one query, then profile and knowledge side by side.
  const { data } = await supabaseAdmin
    .from("sessions")
    .select("profile_id, agent_id, agents(name, instructions, profile_id)")
    .eq("id", sessionId)
    .maybeSingle();

  const session = data as unknown as SessionRow | null;
  const embedded = session?.agents ?? null;
  const agent = Array.isArray(embedded) ? (embedded[0] ?? null) : embedded;
  const agentId = session?.agent_id ?? null;
  const profileId = session?.profile_id ?? agent?.profile_id ?? null;

  const [profile, sources] = await Promise.all([
    profileId
      ? supabaseAdmin.from("profiles").select("profile_text").eq("id", profileId).maybeSingle()
      : null,
    agentId
      ? supabaseAdmin
          .from("knowledge_sources")
          .select("name, content_text")
          .eq("agent_id", agentId)
          .eq("enabled", true)
          .not("content_text", "is", null)
      : null,
  ]);

  // Cap total knowledge to ~30k chars so we don't blow the context window
  const knowledgeTexts: string[] = [];
  const MAX_KNOWLEDGE_CHARS = 30_000;
  let totalChars = 0;
  for (const source of (sources?.data ?? []) as { name: string; content_text: string }[]) {
    if (totalChars >= MAX_KNOWLEDGE_CHARS) break;
    const slice = String(source.content_text).slice(0, MAX_KNOWLEDGE_CHARS - totalChars);
    knowledgeTexts.push(`[${source.name}]\n${slice}`);
    totalChars += slice.length;
  }

  const profileText = (profile?.data as { profile_text?: string | null } | null)?.profile_text;

  return {
    agentName: agent?.name ?? "Sarah",
    customInstructions: agent?.instructions ?? undefined,
    profileText: profileText ?? undefined,
    knowledgeTexts,
  };
}

/** Keeps well-formed messages only, newest last, at most MAX_HISTORY_MESSAGES. */
function toHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim() !== "",
    )
    .map((message) => ({ role: message.role as ChatMessage["role"], content: String(message.content).slice(0, 4000) }))
    .slice(-MAX_HISTORY_MESSAGES);
}

/** For callers that don't send the conversation: read it from the database. */
async function loadStoredHistory(sessionId: string): Promise<ChatMessage[]> {
  const { data: turns } = await supabaseAdmin
    .from("turns")
    .select("role, content")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  return toHistory(turns);
}

/** Saves the turn for the dashboard. Runs after the reply has been sent. */
async function saveTurn(sessionId: string, rawUserText: string, rawReplyText: string) {
  // Urdu that speech recognition wrote in Hindi script is saved in Urdu script.
  const [userText, replyText] = await Promise.all([toUrdu(rawUserText), toUrdu(rawReplyText)]);

  const { error } = await supabaseAdmin
    .from("turns")
    .insert({ session_id: sessionId, role: "user", content: userText });
  if (error) console.error("Could not save the visitor's turn:", error.message);

  // Detect if a lead was captured (email mentioned)
  const emailMatch = userText.match(EMAIL_PATTERN);
  if (emailMatch) {
    const { error: leadError } = await supabaseAdmin.from("leads").insert({
      session_id: sessionId,
      email: emailMatch[0],
      name: userText.match(/(?:my name is|i'?m|i am)\s+([A-Z][a-z]+)/i)?.[1] ?? null,
      interest: "Inbound via avatar widget",
    });
    if (leadError) console.error("Could not save the lead:", leadError.message);
  }

  if (replyText) {
    const { error: replyError } = await supabaseAdmin
      .from("turns")
      .insert({ session_id: sessionId, role: "assistant", content: replyText });
    if (replyError) console.error("Could not save the reply:", replyError.message);
  }
}

/** The avatar already said an acknowledgement, so drop the model's own if it opens with one. */
function dropRepeatedOpener(text: string): string {
  const trimmed = text.replace(
    /^\s*(sure|okay|ok|of course|absolutely|great question|good question|mm-hmm|got it|i see|hi|hello|hey|my pleasure|you're welcome)[,.!]+\s*/i,
    "",
  );
  return trimmed === text ? text : trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Some models put their reasoning in <think> tags at the start. Never speak it. */
function createThinkingFilter() {
  let pending = "";
  let state: "start" | "thinking" | "speaking" = "start";
  return {
    push(text: string): string {
      if (state === "speaking") return text;
      pending += text;
      if (state === "start") {
        const head = pending.trimStart();
        if ("<think>".startsWith(head)) return ""; // could still be the opening tag
        if (!head.startsWith("<think>")) {
          state = "speaking";
          const out = pending;
          pending = "";
          return out;
        }
        state = "thinking";
      }
      const end = pending.indexOf("</think>");
      if (end === -1) return "";
      state = "speaking";
      const out = pending.slice(end + "</think>".length).trimStart();
      pending = "";
      return out;
    },
    flush(): string {
      const out = state === "start" ? pending : "";
      pending = "";
      return out;
    },
  };
}

/**
 * One visitor turn in, the avatar's reply out.
 *
 * Body: { sessionId, userText, history?, personaName?, liveContext?, recentEvents?, stream? }
 * - stream: true sends the reply as plain text while it is being written, so the
 *   avatar can start speaking the first words straight away. Otherwise the whole
 *   reply comes back as JSON: { replyText, leadCaptured }.
 * - history is the conversation so far, oldest first. Without it the history is
 *   read from the database, which costs about a quarter of a second.
 * Body { sessionId, warmup: true } loads the call's agent ahead of the first turn.
 */
export async function POST(req: Request) {
  const startedAt = Date.now();
  try {
    const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const userText = typeof body.userText === "string" ? body.userText.trim() : "";
    const liveContext = body.liveContext as LiveContext | undefined;
    const recentEvents = body.recentEvents as JourneyEvent[] | undefined;
    const personaName = body.personaName;
    // An acknowledgement the avatar already said the moment the visitor stopped
    // talking (see pickOpener in brain-client). The reply continues after it.
    const opener = typeof body.opener === "string" ? body.opener.trim().slice(0, 40) : "";

    // Sent when a call starts: wake this function and load the call's agent
    // while the video connects, so the first reply pays for neither.
    if (sessionId && body.warmup === true) {
      await loadAgentContext(sessionId);
      return new Response(null, { status: 204 });
    }

    if (!sessionId || !userText) {
      return NextResponse.json(
        { error: "sessionId and userText are required" },
        { status: 400 }
      );
    }

    const contextWasLoaded = contextCache.has(sessionId);
    const clientHistory = Array.isArray(body.history) ? toHistory(body.history) : null;
    const [context, storedHistory] = await Promise.all([
      loadAgentContext(sessionId),
      clientHistory ? null : loadStoredHistory(sessionId),
    ]);
    const contextMs = Date.now() - startedAt;

    let agentName = context.agentName;
    let customInstructions = context.customInstructions;

    // A homepage demo call with one of our own avatars: speak as that avatar,
    // with what it needs to know about Ruhana. Only names from our library count.
    if (typeof personaName === "string" && libraryAvatarNames.has(personaName)) {
      agentName = personaName;
      customInstructions = [RUHANA_HOMEPAGE_CONTEXT, customInstructions].filter(Boolean).join("\n\n");
    }

    const basePrompt = buildSystemPrompt(
      agentName,
      context.profileText,
      customInstructions,
      context.knowledgeTexts,
      liveContext,
      recentEvents
    );
    const finalSystemPrompt = opener
      ? `${basePrompt}\n\nSPOKEN SO FAR: You have already started this reply out loud with "${opener}". Continue straight on from there. Don't repeat it, don't greet again and don't open with another filler word.`
      : basePrompt;

    const messages: ChatMessage[] = [
      ...(clientHistory ?? storedHistory ?? []),
      { role: "user" as const, content: userText },
    ].slice(-MAX_HISTORY_MESSAGES);

    // Prompt Inspection Log (local development, or BRAIN_PROMPT_LOG=true)
    if (SHOW_PROMPTS) {
      console.log("\n" + "=".repeat(70));
      console.log("🧠 [AGENT BRAIN PROMPT INSPECTION]");
      console.log("=".repeat(70));
      console.log(`Session ID:   ${sessionId}`);
      console.log(`User Input:   "${userText}"`);
      console.log("\n--- [LIVE VISITOR CONTEXT RECEIVED] ---");
      if (liveContext) {
        console.log(`URL / Path:     ${liveContext.path || liveContext.url || "N/A"}`);
        console.log(`Scroll Depth:   ${typeof liveContext.scrollDepth === "number" ? liveContext.scrollDepth + "%" : "N/A"}`);
        console.log(`Visible Section: ${liveContext.visibleSection || "None"}`);
        console.log(`Last Click:     ${liveContext.lastClick || "None"}`);
      } else {
        console.log("No live context sent.");
      }
      console.log("\n--- [VISITOR BROWSING JOURNEY] ---");
      if (recentEvents && recentEvents.length > 0) {
        console.log(formatJourney(recentEvents));
      } else {
        console.log("No browsing history events sent.");
      }
      console.log("\n--- [FINAL SYSTEM PROMPT SENT TO LLM] ---");
      console.log(finalSystemPrompt);
      console.log("=".repeat(70) + "\n");
    }

    const leadCaptured = EMAIL_PATTERN.test(userText);

    // Ask OpenAI for the sales reply, streamed so the avatar can start talking
    // on the first words instead of waiting for the whole answer.
    const llmAbort = new AbortController();
    let completion: AsyncIterable<{ choices: { delta?: { content?: string | null } }[] }> | null = null;
    if (process.env.PAUSE_LLM !== "true") {
      const request = {
        model: OPENAI_VOICE_MODEL,
        max_completion_tokens: 200,
        reasoning_effort: OPENAI_VOICE_REASONING_EFFORT,
        stream: true as const,
        messages: [{ role: "system" as const, content: finalSystemPrompt }, ...messages],
      };
      try {
        try {
          try {
            completion = await openai.chat.completions.create(
              { ...request, service_tier: OPENAI_VOICE_SERVICE_TIER },
              { signal: llmAbort.signal },
            );
          } catch (error) {
            // If the account ever loses priority processing, answer at the normal speed.
            if (OPENAI_VOICE_SERVICE_TIER === "default" || (error as { status?: number }).status !== 400) throw error;
            completion = await openai.chat.completions.create(request, { signal: llmAbort.signal });
          }
        } catch (error) {
          // If this OpenAI key can't use the voice model, answer with the main
          // model instead. It's slower, but it's what calls always used before.
          if (llmAbort.signal.aborted || OPENAI_VOICE_MODEL === OPENAI_MODEL) throw error;
          console.error(
            `Voice model ${OPENAI_VOICE_MODEL} failed, answering with ${OPENAI_MODEL}:`,
            error instanceof Error ? error.message : error,
          );
          completion = await openai.chat.completions.create(
            { ...request, model: OPENAI_MODEL, reasoning_effort: OPENAI_REASONING_EFFORT },
            { signal: llmAbort.signal },
          );
        }
      } catch (error) {
        after(() => saveTurn(sessionId, userText, ""));
        throw error;
      }
    }
    const modelMs = Date.now() - startedAt - contextMs;

    let reply = "";
    let firstWordsAt = 0;
    let finishedAt = 0;
    let resolveReply: (text: string) => void = () => {};
    const replyDone = new Promise<string>((resolve) => {
      resolveReply = resolve;
    });
    const finish = () => {
      if (finishedAt) return;
      finishedAt = Date.now();
      resolveReply(reply.trim());
    };

    // Save the turn and log the timings once the reply has gone out.
    after(async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const replyText = await Promise.race([
        replyDone,
        new Promise<string>((resolve) => {
          timer = setTimeout(() => resolve(reply.trim()), 60_000);
        }),
      ]);
      clearTimeout(timer);
      await saveTurn(sessionId, userText, opener && replyText ? `${opener} ${replyText}` : replyText);
      const firstWords = firstWordsAt ? `${firstWordsAt - startedAt}ms` : "none";
      const whole = finishedAt ? `${finishedAt - startedAt}ms` : "unfinished";
      console.log(
        `[brain] ${sessionId.slice(0, 8)} context ${contextMs}ms${contextWasLoaded ? " (cached)" : ""}, model ${modelMs}ms, first words ${firstWords}, whole reply ${whole}`,
      );
    });

    async function* replyChunks(): AsyncGenerator<string> {
      try {
        if (!completion) {
          console.log("⏸️ [LLM PAUSED] Skipping OpenAI call. Returning contextual mock reply.");
          const sectionInfo = liveContext?.visibleSection ? ` looking at "${liveContext.visibleSection}"` : "";
          const scrollInfo = typeof liveContext?.scrollDepth === "number" ? ` (${liveContext.scrollDepth}% scrolled)` : "";
          reply = `[Test Mode] Got it! I see you are on ${liveContext?.path || "the page"}${sectionInfo}${scrollInfo}. How can I assist you further?`;
          firstWordsAt = Date.now();
          yield reply;
          return;
        }

        const filter = createThinkingFilter();
        // With an opener, hold the first few words to drop a repeated "Sure," etc.
        let lead: string | null = opener ? "" : null;
        try {
          for await (const chunk of completion) {
            let text = filter.push(chunk.choices[0]?.delta?.content ?? "");
            if (!text) continue;
            if (lead !== null) {
              lead += text;
              if (lead.length < 24 && !/[.!?,]\s/.test(lead)) continue;
              text = dropRepeatedOpener(lead);
              lead = null;
              if (!text) continue;
            }
            if (!firstWordsAt) firstWordsAt = Date.now();
            reply += text;
            yield text;
          }
          const tail = (lead !== null ? dropRepeatedOpener(lead + filter.flush()) : filter.flush());
          if (tail) {
            if (!firstWordsAt) firstWordsAt = Date.now();
            reply += tail;
            yield tail;
          }
        } catch (error) {
          if (!llmAbort.signal.aborted) {
            console.error("Brain stream error:", error instanceof Error ? error.message : error);
          }
        }

        if (!reply.trim() && !llmAbort.signal.aborted) {
          reply = FALLBACK_REPLY;
          yield FALLBACK_REPLY;
        }
      } finally {
        finish();
      }
    }

    if (body.stream === true) {
      const chunks = replyChunks();
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          let next: IteratorResult<string>;
          try {
            next = await chunks.next();
          } catch {
            next = { done: true, value: undefined };
          }
          try {
            if (next.done) controller.close();
            else controller.enqueue(encoder.encode(next.value));
          } catch {
            // The visitor already left.
          }
        },
        cancel() {
          // The visitor cut in or hung up: stop writing the rest of the answer.
          llmAbort.abort();
          void chunks.return(undefined);
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store, no-transform",
          "X-Accel-Buffering": "no",
          "X-Lead-Captured": leadCaptured ? "1" : "0",
          "Server-Timing": `context;dur=${contextMs}, model;dur=${modelMs}`,
        },
      });
    }

    let replyText = "";
    for await (const part of replyChunks()) replyText += part;

    return NextResponse.json({
      replyText: replyText.trim(),
      leadCaptured,
      // The full prompt includes the business's private instructions, so it
      // only goes back to the browser during local development.
      ...(SHOW_PROMPTS
        ? {
            debug: {
              systemPrompt: finalSystemPrompt,
              liveContext: liveContext || null,
              recentEvents: recentEvents || [],
            },
          }
        : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Brain error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
