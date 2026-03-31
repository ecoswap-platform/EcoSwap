/**
 * EcoSwap AI — Hybrid Engine (Ollama + Gemini)
 *
 * Routing logic — SAME in both dev and prod:
 *   1. Try Ollama  → success → return
 *   2. Try Gemini  → success → return
 *   3. Both failed → return safe fallback message
 *
 * The difference between dev/prod is only LOG verbosity and which AI
 * is tried FIRST (Ollama in dev, Gemini in prod).
 *
 * FIXES vs previous version:
 *  ✅ Removed isGeminiConfigured() gate before trying Gemini
 *     — now we always attempt Gemini and let it throw its own clear error
 *  ✅ Unified fallback logic — no more separate dev/prod branches that
 *     accidentally skip Gemini in dev
 *  ✅ isOllamaAvailable() only guards the ATTEMPT, not the whole branch
 *  ✅ All errors logged with full message
 */

import { ollamaChat, isOllamaAvailable, OllamaMessage } from "./ollama";
import { geminiChat }                                     from "./gemini";

export type AiSource = "ollama" | "gemini" | "fallback";

export interface HybridResult {
  text:   string;
  source: AiSource;
}

export interface HybridOptions {
  systemPrompt: string;
  history:      Array<{ role: "user" | "assistant"; content: string }>;
  userMessage:  string;
}

const IS_DEV = process.env.NODE_ENV === "development";

const SAFE_FALLBACK =
  "I'm currently unavailable. Please try again in a moment, " +
  "or browse items directly at /items.";

/**
 * Main entry point — NEVER throws, always returns a HybridResult.
 *
 * Dev order:  Ollama → Gemini → fallback
 * Prod order: Gemini → Ollama → fallback
 */
export async function hybridAiChat(opts: HybridOptions): Promise<HybridResult> {
  const { systemPrompt, history, userMessage } = opts;

  console.log(`[Hybrid] Starting — env: ${IS_DEV ? "development" : "production"}`);
  console.log(`[Hybrid] Message: "${userMessage.slice(0, 60)}..."`);

  // Shared Ollama message format
  const ollamaMessages: OllamaMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user",   content: userMessage },
  ];

  if (IS_DEV) {
    // ── DEV: Ollama first ────────────────────────────────────────────────────
    console.log("[Hybrid][Dev] Checking Ollama availability...");
    const ollamaUp = await isOllamaAvailable();

    if (ollamaUp) {
      try {
        console.log("[Hybrid][Dev] Attempting Ollama...");
        const text = await ollamaChat(ollamaMessages);
        console.log("[Hybrid][Dev] ✅ Ollama success");
        return { text, source: "ollama" };
      } catch (err: any) {
        console.warn("[Hybrid][Dev] ❌ Ollama failed:", err?.message ?? err);
        // Fall through to Gemini
      }
    } else {
      console.log("[Hybrid][Dev] Ollama not running — skipping to Gemini");
    }

    // ── DEV: Gemini fallback ─────────────────────────────────────────────────
    // NOTE: We always attempt Gemini here regardless of isGeminiConfigured().
    // geminiChat() itself will throw a clear error if the key is missing.
    try {
      console.log("[Hybrid][Dev] Attempting Gemini...");
      const text = await geminiChat(systemPrompt, history, userMessage);
      console.log("[Hybrid][Dev] ✅ Gemini success");
      return { text, source: "gemini" };
    } catch (err: any) {
      console.warn("[Hybrid][Dev] ❌ Gemini failed:", err?.message ?? err);
    }

  } else {
    // ── PROD: Gemini first ───────────────────────────────────────────────────
    try {
      console.log("[Hybrid][Prod] Attempting Gemini...");
      const text = await geminiChat(systemPrompt, history, userMessage);
      console.log("[Hybrid][Prod] ✅ Gemini success");
      return { text, source: "gemini" };
    } catch (err: any) {
      console.warn("[Hybrid][Prod] ❌ Gemini failed:", err?.message ?? err);
      // Fall through to Ollama
    }

    // ── PROD: Ollama fallback (self-hosted Ollama on server) ─────────────────
    console.log("[Hybrid][Prod] Checking Ollama availability...");
    const ollamaUp = await isOllamaAvailable();

    if (ollamaUp) {
      try {
        console.log("[Hybrid][Prod] Attempting Ollama fallback...");
        const text = await ollamaChat(ollamaMessages);
        console.log("[Hybrid][Prod] ✅ Ollama fallback success");
        return { text, source: "ollama" };
      } catch (err: any) {
        console.warn("[Hybrid][Prod] ❌ Ollama fallback failed:", err?.message ?? err);
      }
    } else {
      console.log("[Hybrid][Prod] Ollama also not available");
    }
  }

  // ── Both failed ──────────────────────────────────────────────────────────
  console.warn("[Hybrid] ❌ No AI available — returning safe fallback");
  return { text: SAFE_FALLBACK, source: "fallback" };
}
