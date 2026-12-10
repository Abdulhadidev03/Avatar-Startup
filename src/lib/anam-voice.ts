/**
 * How Anam decides a visitor has finished talking, for every live call.
 *
 * When Anam isn't sure someone has finished (for example after "...and I was
 * wondering"), it waits for a stretch of silence before answering. Its default
 * is 5 s, which caused the 10–15 s replies. 1.2 s still lets people pause
 * mid-thought: in tests a trailing-off sentence went from 6.2 s to 2.3 s, and
 * normal questions were unaffected. The speech recogniser stays on Anam's
 * default, which handled spoken Urdu faster than Deepgram.
 */
export const ANAM_VOICE_DETECTION = {
  silenceBeforeAutoEndTurnSeconds: 1.2,
} as const;
