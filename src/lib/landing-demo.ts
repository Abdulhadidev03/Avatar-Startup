import { supabaseAdmin } from "@/lib/supabase";

export type AnamAvatar = {
  id?: string;
  displayName?: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  createdByOrganizationId?: string | null;
};

export type LiveAgent = {
  id: string;
  name: string;
  profile_id: string | null;
  anam_avatar_id: string | null;
  anam_voice_id: string | null;
  avatar_image_url: string | null;
};

async function anamGet<T>(path: string, apiKey: string): Promise<T | null> {
  try {
    const response = await fetch(`https://api.anam.ai/v1${path}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Ruhana's own default face (Sarah, a custom avatar on our Anam account).
 * Used whenever an agent has no usable avatar, so a fallback never lands on
 * one of Anam's stock avatars.
 */
export const RUHANA_DEFAULT_AVATAR_ID = "b52f072b-84c6-4d8f-aca5-1a26b9e39589";

/** True for avatars our own organisation created, false for Anam's stock library. */
export function isOwnAvatar(avatar?: { createdByOrganizationId?: string | null } | null): boolean {
  return Boolean(avatar?.createdByOrganizationId);
}

/**
 * Picks the fallback avatar id from a list: the ANAM_AVATAR_ID env value only if
 * it is one of our own avatars, then our default, then any own avatar. Stock
 * avatars are only ever used when the account has no avatars of its own.
 */
export function pickFallbackAvatarId(
  avatars: Array<{ id?: string; createdByOrganizationId?: string | null }>,
): string | null {
  const own = (id?: string | null) =>
    id ? avatars.find((avatar) => avatar.id === id && isOwnAvatar(avatar))?.id : undefined;
  return (
    own(process.env.ANAM_AVATAR_ID) ??
    own(RUHANA_DEFAULT_AVATAR_ID) ??
    avatars.find((avatar) => avatar.id && isOwnAvatar(avatar))?.id ??
    avatars.find((avatar) => avatar.id)?.id ??
    null
  );
}

export async function listAnamAvatars(apiKey: string): Promise<AnamAvatar[]> {
  // Anam lists 10 avatars per page by default, so ours could fall off the
  // first page once the account has more.
  const payload = await anamGet<unknown>("/avatars?perPage=100", apiKey);
  if (Array.isArray(payload)) return payload as AnamAvatar[];
  const record = payload as { data?: unknown; avatars?: unknown } | null;
  if (Array.isArray(record?.data)) return record.data as AnamAvatar[];
  if (Array.isArray(record?.avatars)) return record.avatars as AnamAvatar[];
  return [];
}

/**
 * The agent the public landing demo speaks as. A local or deployment-specific
 * LANDING_DEMO_AGENT_ID can pin the demo without changing any installed widget;
 * otherwise the most recently created Live agent remains the default. Both the
 * preview media and the session route use this resolver so they cannot disagree.
 */
export async function getLiveAgent(): Promise<LiveAgent | null> {
  const preferredAgentId = process.env.LANDING_DEMO_AGENT_ID?.trim();

  if (preferredAgentId) {
    const { data: preferredAgent } = await supabaseAdmin
      .from("agents")
      .select("id, name, profile_id, anam_avatar_id, anam_voice_id, avatar_image_url")
      .eq("id", preferredAgentId)
      .eq("status", "Live")
      .maybeSingle();

    if (preferredAgent) return preferredAgent as LiveAgent;
  }

  const { data } = await supabaseAdmin
    .from("agents")
    .select("id, name, profile_id, anam_avatar_id, anam_voice_id, avatar_image_url")
    .eq("status", "Live")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data as LiveAgent | null) ?? null;
}

/**
 * Single source of truth for which Anam avatar the landing demo uses.
 *
 * The preview image and the live stream used to resolve this independently,
 * which let them disagree. The preview looked only for an org-owned avatar and
 * had no fallback, while the session route fell back to ANAM_AVATAR_ID. After
 * an API-key rotation there were no org-owned avatars at all, so the preview
 * fell through to a hardcoded sprite while the stream showed ANAM_AVATAR_ID.
 *
 * `preferredId` is an agent's stored anam_avatar_id. It is honoured only when
 * that avatar still exists under the current key — ids saved under a previous
 * key would otherwise 404 and take the whole demo down with them.
 */
export async function resolveLandingAvatar(
  apiKey: string,
  preferredId?: string | null,
): Promise<AnamAvatar | null> {
  const avatars = await listAnamAvatars(apiKey);
  if (avatars.length === 0) return null;

  const byId = (id?: string | null) => (id ? avatars.find((avatar) => avatar.id === id) : undefined);

  // An agent's own explicit choice wins. Otherwise fall back to one of our own
  // avatars, never to a stock one (see pickFallbackAvatarId).
  const chosen = byId(preferredId) ?? byId(pickFallbackAvatarId(avatars));

  if (!chosen?.id) return null;

  // The list endpoint can omit media, so top up from the detail endpoint.
  if (chosen.imageUrl && chosen.videoUrl) return chosen;
  const detail = await anamGet<AnamAvatar>(`/avatars/${chosen.id}`, apiKey);
  return { ...chosen, ...(detail ?? {}), id: chosen.id };
}
