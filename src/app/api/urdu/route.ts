import { NextResponse } from "next/server";
import { toUrdu } from "@/lib/urdu-convert";

// Rewrites a visitor's Urdu, which speech recognition wrote in Hindi script, in
// Urdu script for the call transcript. Calls show an instant version first.

const requests = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 120; // per visitor IP in ten minutes

function allowed(ip: string) {
  const now = Date.now();
  const current = requests.get(ip);
  if (!current || current.resetAt <= now) {
    if (requests.size > 5000) requests.clear();
    requests.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_REQUESTS) return false;
  current.count += 1;
  return true;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowed(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.slice(0, 1000) : "";
  return NextResponse.json({ text: text ? await toUrdu(text) : "" });
}
