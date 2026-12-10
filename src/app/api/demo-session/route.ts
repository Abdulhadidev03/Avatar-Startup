import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getLiveAgent, resolveLandingAvatar } from "@/lib/landing-demo";
import { libraryAvatar } from "@/lib/avatar-library";
import { ANAM_VOICE_DETECTION } from "@/lib/anam-voice";

const requests = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
// Per visitor IP in ten minutes. High enough that a presenter can retry a few
// times during a live demo, low enough to protect the account's minutes.
const MAX_SESSIONS = 12;

function allowed(ip: string) {
  const now = Date.now();
  const current = requests.get(ip);
  if (!current || current.resetAt <= now) {
    requests.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_SESSIONS) return false;
  current.count += 1;
  return true;
}

// Anam accepts a session token for any avatar id and only fails once the video
// starts, so check that a picked avatar really exists on this key first.
const avatarCheck = new Map<string, { ok: boolean; expiresAt: number }>();
async function avatarExists(apiKey: string, avatarId: string) {
  const cached = avatarCheck.get(avatarId);
  if (cached && cached.expiresAt > Date.now()) return cached.ok;
  let ok = false;
  try {
    const response = await fetch(`https://api.anam.ai/v1/avatars/${avatarId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    ok = response.ok;
  } catch {
    ok = false;
  }
  avatarCheck.set(avatarId, { ok, expiresAt: Date.now() + 10 * 60 * 1000 });
  return ok;
}

function mintSessionToken(apiKey: string, persona: { name: string; avatarId: string; voiceId: string }) {
  return fetch("https://api.anam.ai/v1/auth/session-token", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personaConfig: {
        name: persona.name,
        avatarId: persona.avatarId,
        avatarModel: "cara-4",
        voiceId: persona.voiceId,
        llmId: "CUSTOMER_CLIENT_V1",
        voiceDetectionOptions: ANAM_VOICE_DETECTION,
      },
      // Portrait keeps the whole head in frame: Anam's landscape render crops
      // the top of the source image, which put heads against the top edge.
      sessionOptions: {
        videoWidth: 768,
        videoHeight: 1152,
        videoQuality: "high",
      },
    }),
  });
}

/**
 * Starts a homepage demo call. The body may name one of Ruhana's own avatars
 * ({ avatar: "grace" }); anything else, or no body, uses the landing agent's face.
 */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowed(ip)) {
    return NextResponse.json(
      { error: "The live preview has reached its temporary limit. Please try again shortly." },
      { status: 429 },
    );
  }

  const apiKey = process.env.ANAM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "The live preview is not configured yet." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { avatar?: unknown } | null;
  const picked = libraryAvatar(typeof body?.avatar === "string" ? body.avatar : null);

  try {
    const agent = await getLiveAgent();

    // The landing agent's own face: shared with /api/landing-media so the
    // preview still and the live stream resolve to the same avatar.
    const fallbackAvatar = await resolveLandingAvatar(apiKey, agent?.anam_avatar_id);
    const fallback = {
      name: agent?.name ?? fallbackAvatar?.displayName ?? "Ruhana guide",
      avatarId: fallbackAvatar?.id ?? process.env.ANAM_AVATAR_ID ?? "",
      voiceId: agent?.anam_voice_id ?? process.env.ANAM_VOICE_ID ?? "",
    };

    let persona =
      picked && (await avatarExists(apiKey, picked.anamAvatarId))
        ? { name: picked.name, avatarId: picked.anamAvatarId, voiceId: picked.voiceId }
        : fallback;
    if (!persona.avatarId) throw new Error("No avatar is configured");
    if (!persona.voiceId) throw new Error("No voice is configured");

    const { data: session, error: sessionError } = await supabaseAdmin
      .from("sessions")
      .insert({
        page_url: picked ? `/#call-${picked.slug}` : "/#live-demo",
        ...(agent?.id ? { agent_id: agent.id } : {}),
        ...(agent?.profile_id ? { profile_id: agent.profile_id } : {}),
      })
      .select("id")
      .single();

    if (sessionError || !session) throw new Error(sessionError?.message ?? "Could not create the preview");

    const busy = () =>
      NextResponse.json(
        { error: "Someone else is talking to our avatars right now. Please try again in a minute." },
        { status: 503 },
      );

    let anamResponse = await mintSessionToken(apiKey, persona);
    // 429 means the account's live-call limit is full, not that the avatar is wrong.
    if (anamResponse.status === 429) return busy();

    // A picked avatar only exists on the Anam account that created it. If this
    // deployment runs on another key, fall back to the landing agent's face.
    if (!anamResponse.ok && picked && fallback.avatarId && fallback.voiceId) {
      persona = fallback;
      anamResponse = await mintSessionToken(apiKey, persona);
      if (anamResponse.status === 429) return busy();
    }

    if (!anamResponse.ok) throw new Error("The live avatar could not connect");
    const { sessionToken } = await anamResponse.json();

    return NextResponse.json({
      sessionToken,
      sessionId: session.id,
      agentName: persona.name,
      avatarId: persona.avatarId,
      avatar: persona === fallback ? null : picked?.slug ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The live preview could not start";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
