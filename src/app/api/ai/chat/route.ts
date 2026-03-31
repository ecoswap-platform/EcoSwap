/**
 * POST /api/ai/chat  — EcoSwap Hybrid AI Chat endpoint
 *
 * Dev:  Ollama → Gemini → fallback
 * Prod: Gemini → Ollama → fallback
 *
 * Request:  { message, history, lat?, lng?, userName?, userLocation? }
 * Response: { reply, items?, source: "ollama"|"gemini"|"fallback" }
 */

import { NextRequest, NextResponse } from "next/server";
import { hybridAiChat }              from "@/lib/ai/hybrid";
import { buildSystemPrompt }         from "@/lib/ai/ollama";
import { fetchItemsForAiContext }     from "@/lib/ai/context";

export const runtime = "nodejs";

// ── Simple in-memory rate limiter ────────────────────────────────────────────
const rlMap = new Map<string, { n: number; reset: number }>();
function rateOk(ip: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const e   = rlMap.get(ip);
  if (!e || now > e.reset) { rlMap.set(ip, { n: 1, reset: now + windowMs }); return true; }
  if (e.n >= limit) return false;
  e.n++;
  return true;
}

export async function GET() {
  // Health probe — frontend can ping this to show AI mode badge
  const IS_DEV     = process.env.NODE_ENV === "development";
  const hasGemini  = !!(process.env.GEMINI_API_KEY?.length ?? 0 > 10);
  return NextResponse.json({
    mode:   IS_DEV ? "development" : "production",
    gemini: hasGemini,
    // Don't reveal if Ollama is up — that's a server-side concern
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!rateOk(ip)) {
    return NextResponse.json({ error: "Too many requests — please wait." }, { status: 429 });
  }

  let body: any;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const { message, history = [], lat, lng, userName, userLocation } = body;

  if (!message?.trim()) {
    return NextResponse.json({ error: "Message is required" }, { status: 400 });
  }
  if (message.length > 1000) {
    return NextResponse.json({ error: "Message too long (max 1000 chars)" }, { status: 400 });
  }

  // Fetch matching items from Supabase
  const { items, contextString } = await fetchItemsForAiContext(message, lat, lng, 12);

  // Build EcoSwap system prompt with real item context
  const systemPrompt = buildSystemPrompt(contextString, userName, userLocation);

  // Route through hybrid engine (never throws)
  const { text: rawReply, source } = await hybridAiChat({
    systemPrompt,
    history: (history as any[]).slice(-10),
    userMessage: message.trim(),
  });

  // Extract structured item suggestions the LLM may have embedded
  let reply           = rawReply.trim();
  let suggestedItems: any[] = [];

  const jsonMatch = reply.match(/ITEMS_JSON:(\[[\s\S]*?\])/);
  if (jsonMatch) {
    try {
      const parsed  = JSON.parse(jsonMatch[1]);
      const validIds = new Set(items.map(i => i.id));
      if (Array.isArray(parsed)) {
        suggestedItems = parsed
          .filter(p => validIds.has(p.id))
          .map(p => { const full = items.find(i => i.id === p.id); return { ...p, image: full?.images?.[0] ?? null }; })
          .slice(0, 6);
      }
    } catch { /* ignore malformed LLM JSON */ }
    reply = reply.replace(/ITEMS_JSON:\[[\s\S]*?\]/, "").trim();
  }

  // Auto-attach items the AI mentioned by name but didn't produce JSON for
  if (suggestedItems.length === 0 && items.length > 0) {
    const ctx = (message + " " + reply).toLowerCase();
    suggestedItems = items
      .filter(item => item.title.toLowerCase().split(" ").some(w => w.length > 3 && ctx.includes(w)))
      .slice(0, 4)
      .map(item => ({ id: item.id, title: item.title, category: item.category, condition: item.condition, urgency: item.urgency, image: item.images?.[0] ?? null }));
  }

  return NextResponse.json({
    reply,
    items:  suggestedItems.length > 0 ? suggestedItems : undefined,
    source, // "ollama" | "gemini" | "fallback"
  });
}
