# Live call speed: what was slow, what changed

December 2026.

## The problem

Visitors waited 3–7 seconds after they finished talking before the avatar
answered, and sometimes 10–15 seconds.

The reply server's own time came straight from the saved conversations. In
December the gap between saving the visitor's turn and saving the reply had a
median of 4.7 s per reply (worst: 7.0 s).

## The causes, measured

1. **The database and the server are on opposite sides of the world.** The
   database is in Singapore and the reply server is in Washington DC. Every
   reply made six database calls before the AI started and two after. That
   added about 2 s.
2. **The avatar waited for the whole answer** before speaking (1.4–2.8 s).
3. **The AI was set to "think" first** (reasoning "low").
4. **Cold starts.** The first reply of a call often hit a sleeping server.
5. **Anam's turn detection waited up to 5 s.** When Anam isn't sure someone
   has finished (for example, after "…and I was wondering"), it waits for 5 s
   of silence. A test sentence that trailed off took 6.2 s before Anam even
   passed it on. That, on top of causes 1–4, explains the 10–15 s replies.

## What changed

- **Sarah acknowledges instantly.** The moment Anam detects that the visitor
  has stopped talking, the avatar says a short acknowledgement that fits what
  they said, such as "Sure.", "Good question.", "Mm-hmm." or "Hi!" (see
  `pickOpener` in `src/lib/brain-client.ts`). The AI's answer then follows in
  the same speech. The AI is told what was already said, so it carries on
  without repeating it. Any repeated "Sure," it does write is dropped. If the
  reply fails after the acknowledgement, the avatar asks the visitor to say it
  again instead of going quiet. When Anam reports the speech as `**Inaudible**`,
  there is no acknowledgement and the reply asks again.
- **The answer streams.** `/api/brain` streams the reply, and the avatar speaks
  each piece as it arrives.
- **No database calls while a visitor waits.** A call loads its agent once,
  while the video connects (`warmBrain`). The browser sends the conversation
  so far, and turns are saved after the reply has gone out.
- **A faster AI for live replies.** `gpt-6-luna` runs with no reasoning on
  OpenAI's priority tier. In tests it wrote its first sentence in 0.86 s,
  against 1.28 s for `gpt-5.6-terra`. Switch with `OPENAI_VOICE_MODEL`,
  `OPENAI_VOICE_REASONING_EFFORT` and `OPENAI_VOICE_SERVICE_TIER`. If the
  OpenAI key can't use the voice model, replies fall back to `OPENAI_MODEL`
  (slower, but never broken). The log then shows "Voice model … failed".
- **Anam waits at most 1.2 s when unsure** (`src/lib/anam-voice.ts`). The
  trailing-off test sentence went from 6.2 s to 2.3 s. Normal questions, and
  questions with short pauses, were not cut off by this setting.
- **The full prompt no longer goes to visitors' browsers.** It used to include
  a business's private instructions. Now it only goes back in local
  development, or when `BRAIN_PROMPT_LOG=true` is set.

## Results

Measured with recorded spoken questions fed into real Anam calls, from Pakistan.
Anam served the calls from its Europe engine, as it does for the live site.
Times run from the moment the question's speech ends.

| Stage                                      | Before            | After           |
| ------------------------------------------ | ----------------- | --------------- |
| Anam decides the visitor has finished      | 0.3–0.5 s         | 0.3–0.5 s       |
| Same, when the visitor trails off          | 6.2 s             | 2.3 s           |
| **Avatar audibly answers**                 | ~6 s, up to 15 s  | **0.94–1.10 s** |
| AI's first words reach the browser         | 2–5 s             | 0.6–0.7 s after the transcript |
| Substance of the answer starts             | ~6 s              | ~1.5–2 s        |

The first sentence of a call is about 0.4 s slower, because Anam's voice is
still warming up. The greeting Sarah says when a call connects covers that.

## How to check it

- Open the site with `?latency` (for example `ruhanaai.com/?latency`), start a
  call, and open the browser console. Each turn logs:
  - when you stopped talking;
  - when the acknowledgement was sent;
  - when the AI's first words arrived;
  - when the avatar started speaking.
- In Vercel's logs, every reply prints one `[brain] … first words …ms` line.

## The floor, and how to go lower

Anam's own timings set the floor:

- **Deciding the visitor has stopped:** 0.3–0.5 s.
- **Turning text into voice and a moving face:** 0.6–0.65 s.

So even an instant acknowledgement is heard about 0.95–1.1 s after a visitor
stops. Things tested that didn't help:

- `cara-4.1-express` was no faster than `cara-4`.
- A higher `endOfSpeechSensitivity` saved almost nothing and cut people off
  mid-sentence.
- Deepgram speech recognition was about 0.1 s faster for English but slower
  for Urdu (0.84 s), so the default recogniser stays.

Ways to go lower:

1. **Detect the end of speech in the browser.** Start the acknowledgement
   about 0.15 s before Anam confirms, and cancel it if the visitor keeps
   talking. This needs testing on real microphones in noisy rooms first.
2. **Ask Anam** about its lower-latency options. Its changelog mentions
   100–200 ms server-side savings for some setups.

## Languages: Urdu, never Hindi

Calls must stay multilingual: the avatar switches language mid-call. That
needs Anam's automatic language detection, but its multi-language recognisers
(Cartesia Ink-2, Deepgram) have no Urdu, so Urdu speech comes back in Hindi
script. Anam's own recogniser does support Urdu, but only one language per
call. In tests it turned two of three American-English questions into Urdu,
and it slowed Urdu turns. Anam has no setting that excludes Hindi.

So detection stays automatic, and Hindi script is turned into Urdu on our side:

- **On screen.** The visitor's line shows in Urdu script straight away, using
  a letter-by-letter conversion (`src/lib/urdu-script.ts`). The properly
  spelled Urdu from `/api/urdu` replaces it about a second later.
- **Saved transcripts.** They are converted before saving (`toUrdu` in
  `saveTurn`).
- **The AI.** It is told that Hindi script is Urdu, and to always reply in
  Urdu script and never write Devanagari.

In a test with spoken Urdu, the Hindi-script transcript
"क्या आपका अवतार मेरे restaurant में उर्दू में बात कर सकता है?" showed at once as
"کیا آپکا اوتار میرے restaurant میں اردو میں بات کر سکتا ہے؟". The corrected
"کیا آپ کا…" followed about a second later. Sarah answered in Urdu script, and
was audible at 1.02 s.

Anam's automatic detection still has two weaknesses with Pakistani speech, both
of which happen on the live site today:

- It sometimes misses a short Urdu question (`**Inaudible**`).
- It sometimes ends a turn too early with Pakistani-accented English.

A more patient `endOfSpeechSensitivity` could reduce the early cut-offs, but
that wasn't tested.

## Other findings

- The dashboard is still slow for the same reason calls were: each page makes
  several Singapore round trips. Live calls no longer depend on that.
- On 11 December 2026 testing used up the Anam account's minutes for the
  billing period. Anam then refuses new calls on the live site too (HTTP 429:
  "no available minutes"). Visitors now see "Our avatars are taking a short
  break" instead of Anam's "please upgrade your plan". Check remaining
  minutes before load tests, and consider a separate Anam account for testing.
