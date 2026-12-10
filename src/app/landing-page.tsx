"use client";

/* eslint-disable @next/next/no-img-element */

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { AnamClient } from "@anam-ai/js-sdk";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { avatarLibrary, libraryAvatar, type LibraryAvatar } from "@/lib/avatar-library";
import {
  fetchUrdu,
  hasHindiScript,
  callStartError,
  isAbortError,
  markAvatarSpeech,
  markLatency,
  pickOpener,
  showInUrdu,
  speakBrainReply,
  warmBrain,
  type BrainMessage,
} from "@/lib/brain-client";
import { pricingPlans } from "@/lib/pricing";

type LandingPageProps = {
  authenticated: boolean;
  /** Avatar slug from ?call=, so links can open that avatar's call. */
  initialCall?: string | null;
};

// Typed after "for" in the hero, one at a time.
const HERO_WORDS = ["your business", "sales teams", "customer support", "your front desk", "your brand"] as const;

/* ------------------------------------------------------------------ icons */

type IconName = "phone" | "mic" | "micOff" | "end" | "send" | "arrow" | "close" | "eye" | "book" | "globe" | "check" | "people" | "heart" | "bolt";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "phone":
      return <svg {...common}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/></svg>;
    case "mic":
      return <svg {...common}><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>;
    case "micOff":
      return <svg {...common}><path d="m3 3 18 18M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v3"/></svg>;
    case "end":
      return <svg {...common}><path d="M3.6 13.4a13 13 0 0 1 16.8 0l-1.6 2.6a1.6 1.6 0 0 1-2 .6l-2.2-1a1.6 1.6 0 0 1-.9-1.4v-1.4a10.7 10.7 0 0 0-3.4 0v1.4a1.6 1.6 0 0 1-.9 1.4l-2.2 1a1.6 1.6 0 0 1-2-.6Z"/></svg>;
    case "send":
      return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
    case "arrow":
      return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6"/></svg>;
    case "close":
      return <svg {...common}><path d="M6 6l12 12M18 6 6 18"/></svg>;
    case "eye":
      return <svg {...common}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>;
    case "book":
      return <svg {...common}><path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2Z"/><path d="M8 7h8M8 11h6"/></svg>;
    case "globe":
      return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4.5 4.5L19 7"/></svg>;
    case "people":
      return <svg {...common}><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.6c1.6.8 2.6 2.6 3 5.4"/></svg>;
    case "heart":
      return <svg {...common}><path d="M12 20.5s-8-4.6-8-10.6A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.9c0 6-8 10.6-8 10.6Z"/></svg>;
    case "bolt":
      return <svg {...common}><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>;
  }
}

/* ------------------------------------------------------------------ hooks */

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Adds .is-in to [data-reveal] elements as they scroll into view. */
function useReveal() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}

/**
 * Types each word out letter by letter, holds it, deletes it letter by letter,
 * then types the next one, like a person typing.
 */
function useTypewriter(words: readonly string[], paused: boolean) {
  const [text, setText] = useState(words[0]);
  useEffect(() => {
    if (paused) return;
    let wordIndex = 0;
    let length = words[0].length;
    let deleting = true;
    let timer = 0;
    const tick = () => {
      const word = words[wordIndex];
      if (deleting) {
        length -= 1;
        setText(word.slice(0, length));
        if (length === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          timer = window.setTimeout(tick, 320);
        } else {
          timer = window.setTimeout(tick, 38);
        }
      } else {
        const next = words[wordIndex];
        length += 1;
        setText(next.slice(0, length));
        if (length === next.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1900);
        } else {
          timer = window.setTimeout(tick, 70 + Math.random() * 45);
        }
      }
    };
    timer = window.setTimeout(tick, 2200);
    return () => window.clearTimeout(timer);
  }, [paused, words]);
  return paused ? words[0] : text;
}

/* --------------------------------------------------------------- bubbles */

/** [left, top, size] for tablet (t) and phone (m) screens. */
type SpotOverride = [string, string, number];
type BubbleSpot = { slug: string; size: number; left: string; top: string; delay: number; t?: SpotOverride; m?: SpotOverride; hideOnPhone?: boolean };

// Bubble centres. Desktop values are shares of the stage; on tablets and
// phones the faces sit above and below the copy and peek in from the edges.
const HERO_BUBBLES: BubbleSpot[] = [
  { slug: "adam", size: 132, left: "9.5%", top: "19%", delay: 0, t: ["12%", "84px", 92], m: ["15%", "78px", 70] },
  { slug: "sarah-animated", size: 92, left: "20.5%", top: "48%", delay: 1, t: ["62%", "64px", 70], m: ["60%", "66px", 56] },
  { slug: "grace", size: 120, left: "10.5%", top: "70%", delay: 2, t: ["14%", "calc(100% - 96px)", 88], m: ["17%", "calc(100% - 84px)", 68] },
  { slug: "rumi", size: 86, left: "23%", top: "87%", delay: 3, t: ["60%", "calc(100% - 78px)", 70], m: ["62%", "calc(100% - 70px)", 58] },
  { slug: "tomas", size: 128, left: "90.5%", top: "18%", delay: 4, t: ["88%", "96px", 88], m: ["86%", "100px", 66] },
  { slug: "kenji", size: 90, left: "79.5%", top: "48%", delay: 5, t: ["5%", "52%", 64], hideOnPhone: true },
  { slug: "isabel", size: 122, left: "90%", top: "69%", delay: 6, t: ["86%", "calc(100% - 112px)", 90], m: ["86%", "calc(100% - 104px)", 64] },
  { slug: "sarah-cartoon", size: 86, left: "77.5%", top: "87%", delay: 7, t: ["95%", "56%", 60], hideOnPhone: true },
];

// Background faces that just float, for depth. Not clickable.
const DECO_BUBBLES: BubbleSpot[] = [
  { slug: "isabel", size: 56, left: "31%", top: "8%", delay: 8, t: ["36%", "38px", 48], m: ["38%", "26px", 40] },
  { slug: "kenji", size: 50, left: "69%", top: "9%", delay: 9, t: ["48%", "108px", 40], m: ["3%", "47%", 54] },
  { slug: "grace", size: 54, left: "30%", top: "95%", delay: 10, t: ["37%", "calc(100% - 34px)", 48], m: ["39%", "calc(100% - 26px)", 40] },
  { slug: "sarah-cartoon", size: 48, left: "70%", top: "94%", delay: 11, t: ["50%", "calc(100% - 150px)", 40], m: ["97%", "57%", 50] },
];

function spotStyle(spot: BubbleSpot) {
  const [tx, ty, ts] = spot.t ?? [spot.left, spot.top, spot.size];
  const [mx, my, ms] = spot.m ?? spot.t ?? [spot.left, spot.top, spot.size];
  return {
    "--s": `${spot.size}px`, "--x": spot.left, "--y": spot.top, "--i": spot.delay,
    "--tx": tx, "--ty": ty, "--ts": `${ts}px`,
    "--mx": mx, "--my": my, "--ms": `${ms}px`,
  } as React.CSSProperties;
}

function DecoBubble({ spot }: { spot: BubbleSpot }) {
  const avatar = libraryAvatar(spot.slug);
  if (!avatar) return null;
  return (
    <span aria-hidden="true" className="rh-deco" style={spotStyle(spot)}>
      <img alt="" src={avatar.bubblePoster} />
    </span>
  );
}

const FINAL_BUBBLES: BubbleSpot[] = [
  { slug: "sarah", size: 152, left: "50%", top: "40%", delay: 0 },
  { slug: "adam", size: 112, left: "27%", top: "30%", delay: 1 },
  { slug: "grace", size: 112, left: "73%", top: "30%", delay: 2 },
  { slug: "tomas", size: 88, left: "9%", top: "58%", delay: 3 },
  { slug: "kenji", size: 82, left: "33%", top: "76%", delay: 4 },
  { slug: "rumi", size: 74, left: "50%", top: "86%", delay: 5 },
  { slug: "sarah-cartoon", size: 82, left: "67%", top: "76%", delay: 6 },
  { slug: "isabel", size: 88, left: "91%", top: "58%", delay: 7 },
];

function AvatarBubble({ spot, onCall, reduced }: { spot: BubbleSpot; onCall: (slug: string) => void; reduced: boolean }) {
  const avatar = libraryAvatar(spot.slug);
  if (!avatar) return null;
  const label = avatar.style === "Realistic" || avatar.style === "Character" ? avatar.name : `${avatar.name} (${avatar.style.toLowerCase()})`;
  return (
    <button
      className={`rh-bubble${spot.hideOnPhone ? " rh-hide-phone" : ""}`}
      onClick={() => onCall(avatar.slug)}
      style={spotStyle(spot)}
      type="button"
      aria-label={`Start a live call with ${label}`}
    >
      <span className="rh-bubble-face">
        {reduced ? (
          <img alt="" src={avatar.bubblePoster} />
        ) : (
          <video autoPlay loop muted playsInline poster={avatar.bubblePoster} preload="auto" src={avatar.bubble} />
        )}
      </span>
      <i className="rh-bubble-live" aria-hidden="true" />
      <span className="rh-bubble-tip">Talk to {label}</span>
    </button>
  );
}

/* ----------------------------------------------------------- face cards */

function HoverVideo({ avatar, className }: { avatar: LibraryAvatar; className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const play = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => undefined);
  };
  const stop = () => videoRef.current?.pause();
  return (
    <div className={`rh-hover-media ${className ?? ""}`.trim()} onBlur={stop} onFocus={play} onMouseEnter={play} onMouseLeave={stop}>
      <img alt={`${avatar.name}, ${avatar.role}`} src={avatar.cardPoster} />
      <video loop muted playsInline preload="none" ref={videoRef} src={avatar.card} />
    </div>
  );
}

/* ------------------------------------------------------------ live call */

type CallStatus = "ready" | "connecting" | "live" | "ended" | "error";
type CallMessage = { role: "user" | "assistant"; text: string };

function CallDialog({ avatar, onClose }: { avatar: LibraryAvatar; onClose: () => void }) {
  const [status, setStatus] = useState<CallStatus>("ready");
  const [name, setName] = useState(avatar.name);
  const [messages, setMessages] = useState<CallMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const anamRef = useRef<AnamClient | null>(null);
  const sessionRef = useRef<{ token: string; id: string; name: string } | null>(null);
  // The conversation so far, sent with each turn. A newer turn cancels a reply
  // that is still on its way.
  const brainHistoryRef = useRef<BrainMessage[]>([]);
  const replyAbortRef = useRef<AbortController | null>(null);
  const historyIndexRef = useRef(-1);
  const attemptRef = useRef(0);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  // Demo calls protect the account's minutes: hang up when nobody has spoken
  // for a while, and never run past a few minutes.
  const liveSinceRef = useRef(0);
  const lastActivityRef = useRef(0);
  const [notice, setNotice] = useState<string | null>(null);

  const addMessage = useCallback((role: CallMessage["role"], text: string) => {
    setMessages((current) => [...current, { role, text }].slice(-6));
  }, []);

  // A visitor's words: Urdu that arrives in Hindi script shows in Urdu script at
  // once, then in properly spelled Urdu when the server returns it.
  const addVisitorLine = useCallback((text: string) => {
    const shown = showInUrdu(text);
    setMessages((current) => [...current, { role: "user" as const, text: shown }].slice(-6));
    if (!hasHindiScript(text)) return;
    void fetchUrdu(text).then((urdu) => {
      if (urdu === shown) return;
      setMessages((current) => {
        const index = current.map((line) => line.role === "user" && line.text === shown).lastIndexOf(true);
        if (index < 0) return current;
        const next = [...current];
        next[index] = { role: "user", text: urdu };
        return next;
      });
    });
  }, []);

  const getSession = useCallback(async () => {
    if (sessionRef.current) return sessionRef.current;
    const response = await fetch("/api/demo-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatar: avatar.slug }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "The call couldn't start. Please try again.");
    const session = { token: String(body.sessionToken), id: String(body.sessionId), name: String(body.agentName ?? avatar.name) };
    sessionRef.current = session;
    brainHistoryRef.current = [];
    warmBrain(session.id);
    setName(session.name);
    return session;
  }, [avatar.name, avatar.slug]);

  const askBrain = useCallback(
    async (text: string, session: { id: string; name: string }, client: AnamClient | null) => {
      replyAbortRef.current?.abort();
      const controller = new AbortController();
      replyAbortRef.current = controller;
      try {
        return await speakBrainReply(
          {
            sessionId: session.id,
            userText: text,
            history: brainHistoryRef.current,
            personaName: session.name,
            liveContext: { path: "/", visibleSection: "Live call on the Ruhana homepage" },
          },
          // Sarah acknowledges straight away; the answer follows as it's written.
          { avatar: client, signal: controller.signal, opener: pickOpener(text) },
        );
      } finally {
        if (replyAbortRef.current === controller) replyAbortRef.current = null;
      }
    },
    [],
  );

  const endCall = useCallback(async () => {
    replyAbortRef.current?.abort();
    attemptRef.current += 1;
    const client = anamRef.current;
    anamRef.current = null;
    if (client) await client.stopStreaming().catch(() => undefined);
    setStatus((current) => (current === "ready" ? current : "ended"));
  }, []);

  const startCall = useCallback(async () => {
    const attempt = attemptRef.current + 1;
    attemptRef.current = attempt;
    setStatus("connecting");
    setError(null);
    setNotice(null);
    try {
      const session = await getSession();
      if (attemptRef.current !== attempt) return;
      const { AnamEvent, createClient } = await import("@anam-ai/js-sdk");
      const client = createClient(session.token);
      anamRef.current = client;
      historyIndexRef.current = -1;

      client.addListener(AnamEvent.SESSION_READY, () => {
        if (attemptRef.current !== attempt) {
          void client.stopStreaming();
          return;
        }
        setStatus("live");
        setMicMuted(false);
        liveSinceRef.current = Date.now();
        lastActivityRef.current = Date.now();
        const greeting = `Hi, I'm ${session.name}. What would you like to know?`;
        addMessage("assistant", greeting);
        void client.talk(greeting);
      });
      client.addListener(AnamEvent.MIC_PERMISSION_DENIED, () => {
        setMicMuted(true);
        setError("Your microphone is off. You can still type below.");
      });
      client.addListener(AnamEvent.CONNECTION_CLOSED, () => {
        anamRef.current = null;
        setStatus((current) => (current === "error" ? current : "ended"));
      });
      // Timings for ?latency: when the visitor stops, and when the avatar starts answering.
      client.addListener(AnamEvent.USER_SPEECH_ENDED, () => markLatency("visitor stopped talking", true));
      client.addListener(AnamEvent.MESSAGE_STREAM_EVENT_RECEIVED, markAvatarSpeech);
      client.addListener(AnamEvent.MESSAGE_HISTORY_UPDATED, async (history) => {
        const index = history.length - 1;
        if (index <= historyIndexRef.current) return;
        const latest = history[index];
        if (!latest || latest.role !== "user") return;
        const text = String(latest.content ?? "").trim();
        if (!text) return;
        markLatency("transcript ready");
        historyIndexRef.current = index;
        lastActivityRef.current = Date.now();
        addVisitorLine(text);
        try {
          const reply = await askBrain(text, session, client);
          if (reply) addMessage("assistant", reply);
        } catch (cause) {
          if (!isAbortError(cause)) setError("I missed that one. Could you say it again?");
        }
      });

      await client.streamToVideoElement("rh-call-video");
      if (attemptRef.current !== attempt) await client.stopStreaming();
    } catch (cause) {
      if (attemptRef.current !== attempt) return;
      setStatus("error");
      setError(callStartError(cause, "The call couldn't start. Please try again."));
    }
  }, [addMessage, addVisitorLine, askBrain, getSession]);

  const toggleMic = useCallback(() => {
    const client = anamRef.current;
    if (!client?.isStreaming()) return;
    if (client.getInputAudioState().isMuted) {
      client.unmuteInputAudio();
      setMicMuted(false);
    } else {
      client.muteInputAudio();
      setMicMuted(true);
    }
  }, []);

  const sendText = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    setError(null);
    lastActivityRef.current = Date.now();
    markLatency("visitor sent a message", true);
    addVisitorLine(text);
    try {
      const session = await getSession();
      const reply = await askBrain(text, session, anamRef.current);
      if (reply) addMessage("assistant", reply);
    } catch (cause) {
      if (!isAbortError(cause)) {
        setError(cause instanceof Error ? cause.message : "That answer didn't come through. Please try again.");
      }
    } finally {
      setSending(false);
    }
  }, [addMessage, addVisitorLine, askBrain, getSession, input, sending]);

  const close = useCallback(() => {
    void endCall();
    onClose();
  }, [endCall, onClose]);

  useEffect(() => {
    startButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [close]);

  useEffect(() => () => {
    attemptRef.current += 1;
    if (anamRef.current) void anamRef.current.stopStreaming();
  }, []);

  // Hang up after 45 quiet seconds, and cap every demo call at 3 minutes.
  useEffect(() => {
    if (status !== "live") return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (now - liveSinceRef.current > 3 * 60_000) {
        void endCall();
        setNotice("Demo calls last up to three minutes. You can call again anytime.");
      } else if (now - lastActivityRef.current > 45_000) {
        void endCall();
        setNotice("We hung up after a quiet minute. Call again whenever you're ready.");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [endCall, status]);

  const live = status === "live";

  return (
    <div className="rh-call-backdrop" onClick={close} role="presentation">
      <div aria-label={`Live call with ${name}`} aria-modal="true" className="rh-call" data-status={status} onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="rh-call-stage">
          <video aria-hidden={!live} autoPlay className="rh-call-stream" id="rh-call-video" playsInline />
          {!live && <video autoPlay className="rh-call-preview" loop muted playsInline poster={avatar.cardPoster} src={avatar.card} />}
          <div className="rh-call-top">
            <span className="rh-call-state"><i />{live ? "Live" : status === "connecting" ? "Connecting" : "Ready"}</span>
            <button aria-label="Close" className="rh-call-close" onClick={close} type="button"><Icon name="close" /></button>
          </div>
          <div className="rh-call-who"><strong>{name}</strong><span>{avatar.role === avatar.style ? `${avatar.style} avatar` : avatar.role} · Ruhana AI</span></div>
          <div className="rh-call-controls">
            {live ? (
              <>
                <button aria-label={micMuted ? "Turn microphone on" : "Turn microphone off"} className="rh-round" data-off={micMuted} onClick={toggleMic} type="button"><Icon name={micMuted ? "micOff" : "mic"} /></button>
                <button className="rh-end" onClick={() => void endCall()} type="button"><Icon name="end" /> End call</button>
              </>
            ) : (
              <button className="rh-start" disabled={status === "connecting"} onClick={() => void startCall()} ref={startButtonRef} type="button">
                <Icon name="phone" /> {status === "connecting" ? "Connecting…" : status === "ended" ? "Call again" : `Start call with ${avatar.name}`}
              </button>
            )}
          </div>
        </div>
        <div className="rh-call-side">
          <div className="rh-call-transcript" aria-live="polite">
            {messages.length === 0 ? (
              <p className="rh-call-empty">Press start and say hello. Ask {avatar.name} anything about Ruhana, like what it costs or how it works.</p>
            ) : messages.map((message, index) => (
              <div className="rh-msg" data-role={message.role} key={`${index}-${message.text.slice(0, 10)}`}>{message.text}</div>
            ))}
            {sending && <div className="rh-msg rh-typing" data-role="assistant"><i /><i /><i /></div>}
          </div>
          {error && <p className="rh-call-error" role="status">{error}</p>}
          {notice && !error && <p className="rh-call-notice" role="status">{notice}</p>}
          <form className="rh-call-form" onSubmit={sendText}>
            <label className="rh-sr" htmlFor="rh-call-input">Type a message</label>
            <input id="rh-call-input" onChange={(event) => setInput(event.target.value)} placeholder="Or type a question" value={input} />
            <button aria-label="Send" disabled={!input.trim() || sending} type="submit"><Icon name="send" size={17} /></button>
          </form>
          <p className="rh-call-note">Your microphone only turns on after you press start.</p>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- use cases */

const USE_CASES = [
  {
    tab: "Retail",
    slug: "isabel",
    where: "Isabel, on a store's website",
    chat: [
      ["q", "Will this chair fit under a 72 cm desk?"],
      ["a", "Yes. Lower the arms to 68 cm and it fits. Want me to add that setup to your cart?"],
      ["q", "Yes please."],
      ["a", "Done. It's in your cart, and delivery is free this week."],
    ],
    does: ["Knows the product", "Adds to cart"],
  },
  {
    tab: "Banking",
    slug: "tomas",
    where: "Tomas, at a branch kiosk",
    chat: [
      ["q", "I want to open an account for my son."],
      ["a", "Happy to help. You'll need his ID and yours. I can book you in with an advisor today."],
      ["q", "Is 3 pm free?"],
      ["a", "It is. You're booked for 3 pm at the front desk."],
    ],
    does: ["Answers in any language", "Books the appointment"],
  },
  {
    tab: "Restaurants",
    slug: "adam",
    where: "Adam, on an ordering screen",
    chat: [
      ["q", "Two burgers, one without onions."],
      ["a", "Got it. Fries are half price with a drink today. Want to add them?"],
      ["q", "Yes, two colas."],
      ["a", "Perfect. That's $18.40. Tap your card when you're ready."],
    ],
    does: ["Takes the order", "Suggests the deal"],
  },
  {
    tab: "Support",
    slug: "grace",
    where: "Grace, in a help center",
    chat: [
      ["q", "My order still hasn't arrived."],
      ["a", "Sorry about that. It's at your local depot and will reach you tomorrow by 2 pm."],
      ["q", "Can I change the address?"],
      ["a", "Yes. I've passed it to the team, and they'll confirm by email within the hour."],
    ],
    does: ["Checks the order", "Hands over to your team"],
  },
] as const;

/* ---------------------------------------------------------------- page */

export default function LandingPage({ authenticated, initialCall = null }: LandingPageProps) {
  const reduced = useReducedMotion();
  const [calling, setCalling] = useState<LibraryAvatar | null>(() => libraryAvatar(initialCall) ?? null);
  const [caseIndex, setCaseIndex] = useState(0);
  const [showSticky, setShowSticky] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const typed = useTypewriter(HERO_WORDS, reduced);
  useReveal();

  const appHref = authenticated ? "/dashboard/agents" : "/sign-in";
  const appLabel = authenticated ? "Go to your avatars" : "Create your avatar";
  const openCall = useCallback((slug: string) => setCalling(libraryAvatar(slug) ?? null), []);
  const activeCase = USE_CASES[caseIndex];
  const caseAvatar = libraryAvatar(activeCase.slug) ?? avatarLibrary[0];

  // Links like /?call=sarah (from the pricing page) open that avatar's call;
  // tidy the address bar so a refresh doesn't reopen it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("call")) return;
    params.delete("call");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting), { threshold: 0.05 });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const sarah = libraryAvatar("sarah") ?? avatarLibrary[0];

  return (
    <div className="rh-root" data-motion={reduced ? "reduced" : "full"}>
      <a className="rh-skip" href="#rh-main">Skip to content</a>

      <SiteNav animate authenticated={authenticated} current="home" />

      <main id="rh-main">
        {/* Hero: the floating faces are the demo. Each one is talking, and any of them starts a live call. */}
        <section className="rh-hero" ref={heroRef}>
          <div className="rh-hero-stage">
            {DECO_BUBBLES.map((spot) => <DecoBubble key={`deco-${spot.slug}`} spot={spot} />)}
            {HERO_BUBBLES.map((spot) => <AvatarBubble key={spot.slug} onCall={openCall} reduced={reduced} spot={spot} />)}
            <div className="rh-hero-copy">
              <h1 aria-label="Create expressive avatars for your business">
                <span className="rh-enter" style={{ "--i": 1 } as React.CSSProperties}>Create expressive avatars</span>
                <span aria-hidden="true" className="rh-hero-line rh-enter" style={{ "--i": 2 } as React.CSSProperties}>
                  for <span className="rh-typed">{typed}</span><i className="rh-caret" />
                </span>
              </h1>
              <p className="rh-hero-sub rh-enter" style={{ "--i": 3 } as React.CSSProperties}>
                Build real-time video agents that look, listen and talk like real people. Your customers get someone to talk to, any time of day.
              </p>
              <div className="rh-hero-cta rh-enter" style={{ "--i": 4 } as React.CSSProperties}>
                <button className="rh-btn rh-btn-talk" onClick={() => openCall("sarah")} type="button"><Icon name="phone" size={17} /> Talk to Sarah</button>
                <Link className="rh-btn rh-btn-soft" href={appHref}>{appLabel}</Link>
              </div>
              <p className="rh-hero-hint rh-enter" style={{ "--i": 5 } as React.CSSProperties}>Tap any face to start a live call. It&apos;s free.</p>
            </div>
          </div>
        </section>

        {/* Avatars */}
        <section className="rh-section" id="avatars">
          <div className="rh-wrap">
            <header className="rh-head" data-reveal>
              <h2>Pick a face.<span>Or create your own.</span></h2>
              <p>Hover over anyone to see them move. Every face here was made by our team, and you can make your own from a photo in about a minute.</p>
            </header>
            <div className="rh-faces">
              {["sarah", "adam", "grace", "tomas"].map((slug, index) => {
                const avatar = libraryAvatar(slug);
                if (!avatar) return null;
                return (
                  <article className="rh-face" data-reveal key={slug} style={{ "--i": index } as React.CSSProperties}>
                    <HoverVideo avatar={avatar} />
                    <div className="rh-face-meta">
                      <div><strong>{avatar.name}</strong><span>{avatar.role}</span></div>
                      <button className="rh-btn rh-btn-talk rh-btn-sm" onClick={() => openCall(slug)} type="button" aria-label={`Talk to ${avatar.name}`}><Icon name="phone" size={15} /> Talk</button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="rh-styles">
              <header className="rh-head rh-head-sm" data-reveal>
                <h3>Realistic, animated or cartoon.<span>One agent, three looks.</span></h3>
                <p>Pick the style that fits your brand. Kids&apos; brands and games can go for a character like Rumi.</p>
              </header>
              <div className="rh-trio">
                {["sarah", "sarah-animated", "sarah-cartoon"].map((slug, index) => {
                  const avatar = libraryAvatar(slug);
                  if (!avatar) return null;
                  return (
                    <div className="rh-trio-item" data-reveal key={slug} style={{ "--i": index } as React.CSSProperties}>
                      <button className="rh-style" onClick={() => openCall(slug)} type="button" aria-label={`Talk to ${avatar.name}, ${avatar.style.toLowerCase()}`}>
                        <HoverVideo avatar={avatar} />
                        <span className="rh-style-meta"><strong>{avatar.style}</strong><span>Sarah</span></span>
                      </button>
                      {index < 2 && <span className="rh-trio-arrow" aria-hidden="true"><Icon name="arrow" size={20} /></span>}
                    </div>
                  );
                })}
                <button className="rh-style rh-character" data-reveal onClick={() => openCall("rumi")} style={{ "--i": 3 } as React.CSSProperties} type="button" aria-label="Talk to Rumi">
                  <HoverVideo avatar={libraryAvatar("rumi") ?? avatarLibrary[0]} />
                  <span className="rh-style-meta"><strong>Character</strong><span>Rumi, for kids and fun brands</span></span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* What's inside */}
        <section className="rh-section rh-soft" id="how-it-works">
          <div className="rh-wrap">
            <header className="rh-center" data-reveal>
              <h2>More than a face.</h2>
              <p>Every Ruhana avatar comes ready to help your customers, not just chat with them.</p>
            </header>
            <div className="rh-anatomy">
              <div className="rh-traits">
                <Trait icon="bolt" index={0} title="Talks in real time">Listens and answers straight away, like a video call with a person.</Trait>
                <Trait icon="book" index={1} title="Knows your business">Answers from your documents and website, not guesses.</Trait>
                <Trait icon="globe" index={2} title="Speaks their language">Talks and listens in 52 languages.</Trait>
              </div>
              <div className="rh-portrait" data-reveal>
                {reduced ? <img alt="Sarah" src={sarah.cardPoster} /> : <video autoPlay loop muted playsInline poster={sarah.cardPoster} src={sarah.card} />}
                <button className="rh-btn rh-btn-talk" onClick={() => openCall("sarah")} type="button"><Icon name="phone" size={17} /> Talk to Sarah</button>
              </div>
              <div className="rh-traits">
                <Trait icon="eye" index={3} title="Sees the context">Knows what your customer is looking at, so it helps with exactly that.</Trait>
                <Trait icon="check" index={4} title="Gets things done">Books meetings, takes details and passes leads to your team.</Trait>
                <Trait icon="heart" index={5} soon title="Reads the room">Notices when someone&apos;s confused or upset, and changes how it helps.</Trait>
              </div>
            </div>
          </div>
        </section>

        {/* Everywhere */}
        <section className="rh-section" id="everywhere">
          <div className="rh-wrap">
            <header className="rh-head" data-reveal>
              <h2>One face, everywhere.<span>Wherever your customers are.</span></h2>
              <p>Put your avatar on a screen at the counter, a kiosk in your branch, or inside your website and app. Same face, same knowledge.</p>
            </header>
            <div className="rh-places">
              <Place avatar={libraryAvatar("adam")} index={0} kind="screen" label="In your store" />
              <Place avatar={libraryAvatar("tomas")} index={1} kind="kiosk" label="In your branch" />
              <Place avatar={libraryAvatar("isabel")} index={2} kind="phone" label="In your app and website" />
            </div>
          </div>
        </section>

        {/* Steps */}
        <section className="rh-section rh-tight">
          <div className="rh-wrap">
            <header className="rh-head" data-reveal>
              <h2>Live in an afternoon.<span>No code needed.</span></h2>
              <p>If you can fill in a form, you can create a Ruhana avatar.</p>
            </header>
            <div className="rh-steps">
              <article className="rh-step" data-reveal style={{ "--i": 0 } as React.CSSProperties}>
                <div className="rh-step-visual"><div className="rh-pick">{["sarah", "adam", "grace", "rumi"].map((slug, index) => <img alt="" className={index === 0 ? "is-on" : ""} key={slug} src={libraryAvatar(slug)?.bubblePoster} />)}</div></div>
                <span>Step 1</span><h4>Pick or create a face</h4><p>Choose one of ours, or upload a photo and get your own in about a minute.</p>
              </article>
              <article className="rh-step" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
                <div className="rh-step-visual"><div className="rh-docs"><b>Price list.pdf</b><b>Returns policy.docx</b><b>yourbusiness.com</b><em>Learning your business</em></div></div>
                <span>Step 2</span><h4>Teach it your business</h4><p>Add your documents and website. It learns your products, prices and policies.</p>
              </article>
              <article className="rh-step" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
                <div className="rh-step-visual"><div className="rh-live-chip"><i /> Sarah is live<small>12 conversations today</small></div></div>
                <span>Step 3</span><h4>Put it to work</h4><p>On a store screen, a kiosk, your app or your website. Read every conversation after.</p>
              </article>
            </div>
          </div>
        </section>

        {/* Use cases */}
        <section className="rh-section rh-soft" id="use-cases">
          <div className="rh-wrap">
            <header className="rh-head" data-reveal>
              <h2>Where Ruhana works.<span>Anywhere a chatbot or a queue is today.</span></h2>
            </header>
            <div className="rh-tabs" data-reveal role="tablist" aria-label="Use cases">
              {USE_CASES.map((item, index) => (
                <button aria-selected={index === caseIndex} className={index === caseIndex ? "is-on" : ""} key={item.tab} onClick={() => setCaseIndex(index)} role="tab" type="button">{item.tab}</button>
              ))}
            </div>
            <div className="rh-case" data-reveal role="tabpanel">
              <div className="rh-case-video">
                {reduced ? <img alt="" src={caseAvatar.cardPoster} /> : <video autoPlay key={caseAvatar.slug} loop muted playsInline poster={caseAvatar.cardPoster} src={caseAvatar.card} />}
                <span className="rh-case-tag">{activeCase.where}</span>
              </div>
              <div className="rh-case-chat" key={activeCase.tab}>
                {activeCase.chat.map(([who, text], index) => (
                  <div className="rh-msg rh-pop" data-role={who === "q" ? "user" : "assistant"} key={text} style={{ "--i": index } as React.CSSProperties}>{text}</div>
                ))}
                <div className="rh-case-foot">
                  <div className="rh-case-does">{activeCase.does.map((item) => <span key={item}>{item}</span>)}</div>
                  <button className="rh-btn rh-btn-talk rh-btn-sm" onClick={() => openCall(caseAvatar.slug)} type="button"><Icon name="phone" size={15} /> Talk to {caseAvatar.name}</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Your own face */}
        <section className="rh-section">
          <div className="rh-wrap rh-own">
            <div data-reveal>
              <h2>A face that&apos;s only yours.</h2>
              <p className="rh-lead">Upload a photo of your brand ambassador, your founder or your mascot, and we&apos;ll turn it into a talking avatar in about a minute. Want something unique? Our team can design one for you.</p>
              <Link className="rh-btn rh-btn-dark" href={appHref}>{appLabel} <Icon name="arrow" size={16} /></Link>
              <p className="rh-fine">Only use photos you have permission to use.</p>
            </div>
            <div className="rh-own-visual" data-reveal>
              <figure><img alt="" src={libraryAvatar("isabel")?.image} /><figcaption>Your photo</figcaption></figure>
              <span aria-hidden="true"><Icon name="arrow" size={22} /></span>
              <figure className="is-live">
                {reduced ? <img alt="" src={libraryAvatar("isabel")?.cardPoster} /> : <video autoPlay loop muted playsInline poster={libraryAvatar("isabel")?.cardPoster} src={libraryAvatar("isabel")?.card} />}
                <figcaption><i /> Talking a minute later</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* Next */}
        <section className="rh-section rh-tight">
          <div className="rh-wrap">
            <div className="rh-next" data-reveal>
              <div>
                <span className="rh-tag">What we&apos;re building next</span>
                <h2>Next, Ruhana learns how you feel.</h2>
                <p className="rh-lead">We&apos;re teaching our avatars to notice when someone&apos;s confused or frustrated. Then they slow down, explain it another way, or bring in a person.</p>
              </div>
              <div className="rh-feel">
                <img alt="" src={libraryAvatar("grace")?.image} />
                <div className="rh-feel-chip rh-feel-a"><small>Grace notices</small>The customer looks confused</div>
                <div className="rh-feel-chip rh-feel-b"><small>So she</small>explains it again, more simply</div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="rh-section rh-tight" id="pricing">
          <div className="rh-wrap">
            <header className="rh-head" data-reveal>
              <h2>Pay for the minutes they talk.<span>Plans from $39 a month.</span></h2>
              <p>When nobody&apos;s talking, you&apos;re not paying. Every plan comes with all of our avatars.</p>
            </header>
            <div className="rh-prices">
              {pricingPlans.map((plan, index) => (
                <Link className={`rh-price${plan.recommended ? " is-pop" : ""}`} data-reveal href="/pricing" key={plan.name} style={{ "--i": index } as React.CSSProperties}>
                  <h5>{plan.name}{plan.recommended && <em>Most popular</em>}</h5>
                  <div className="rh-amount">{plan.name === "Enterprise" ? "Let's talk" : plan.priceLabel}{plan.name !== "Enterprise" && <small> / month</small>}</div>
                  <p>{plan.summary}</p>
                </Link>
              ))}
            </div>
            <div className="rh-more" data-reveal><Link href="/pricing">See full pricing <Icon name="arrow" size={15} /></Link></div>
          </div>
        </section>

        {/* Final */}
        <section className="rh-final rh-soft">
          <div className="rh-final-stage">
            {FINAL_BUBBLES.map((spot) => <AvatarBubble key={spot.slug} onCall={openCall} reduced={reduced} spot={spot} />)}
          </div>
          <div className="rh-wrap" data-reveal>
            <h2>Say hi. They&apos;re live right now.</h2>
            <p className="rh-lead">Tap anyone to start talking. No sign-up needed.</p>
            <div className="rh-hero-cta">
              <button className="rh-btn rh-btn-talk" onClick={() => openCall("sarah")} type="button"><Icon name="phone" size={17} /> Talk to Sarah</button>
              <Link className="rh-btn rh-btn-soft" href={appHref}>{appLabel}</Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <button aria-label="Talk to Sarah" className={`rh-sticky${showSticky && !calling ? " is-on" : ""}`} onClick={() => openCall("sarah")} type="button">
        <span className="rh-sticky-face">{reduced ? <img alt="" src={sarah.bubblePoster} /> : <video autoPlay loop muted playsInline poster={sarah.bubblePoster} src={sarah.bubble} />}</span>
        <span className="rh-sticky-copy"><strong>Talk to Sarah</strong><small>She&apos;s live now</small></span>
        <span className="rh-sticky-call"><Icon name="phone" size={16} /></span>
      </button>

      {calling && <CallDialog avatar={calling} key={calling.slug} onClose={() => setCalling(null)} />}
    </div>
  );
}

function Trait({ icon, index, title, soon, children }: { icon: IconName; index: number; title: string; soon?: boolean; children: React.ReactNode }) {
  return (
    <div className="rh-trait" data-reveal style={{ "--i": index } as React.CSSProperties}>
      <span className="rh-trait-icon"><Icon name={icon} size={19} /></span>
      <strong>{title}{soon && <em>Coming soon</em>}</strong>
      <p>{children}</p>
    </div>
  );
}

function Place({ avatar, index, kind, label }: { avatar: LibraryAvatar | undefined; index: number; kind: "screen" | "kiosk" | "phone"; label: string }) {
  if (!avatar) return null;
  return (
    <figure className={`rh-place is-${kind}`} data-reveal style={{ "--i": index } as React.CSSProperties}>
      <div className="rh-place-scene">
        <div className="rh-device">
          <video autoPlay loop muted playsInline poster={avatar.cardPoster} src={avatar.card} />
        </div>
      </div>
      <figcaption><strong>{label}</strong><span>{avatar.name}, {avatar.role.toLowerCase()}</span></figcaption>
    </figure>
  );
}
