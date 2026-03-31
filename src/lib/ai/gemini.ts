/**
 * EcoSwap AI — Gemini API integration (production-ready)
 *
 * Free tier: 15 req/min · 1,000,000 tokens/day
 * Get free key: https://aistudio.google.com/app/apikey
 *
 * FIXES APPLIED vs previous version:
 *  ✅ Endpoint: v1beta → v1
 *  ✅ Model: gemini-1.5-flash → gemini-1.5-flash-latest
 *  ✅ systemInstruction removed → system prompt injected as first user message
 *  ✅ GEMINI_API_KEY read inside function (not module-level const)
 *  ✅ Full debug logging at every step
 *  ✅ Safe candidates[] parsing — handles empty array without crash
 *  ✅ Throws proper Error so hybrid.ts can always catch cleanly
 *  ✅ AbortController timeout (25 seconds)
 *  ✅ Detailed error extraction from Gemini's error JSON
 */

// ── Constants ────────────────────────────────────────────────────────────────
const GEMINI_API_VERSION = "v1";                          // gemini-2.5-flash is stable on v1 (2026)
const GEMINI_MODEL       = "gemini-2.5-flash";           // free tier 2026, stable v1 endpoint
const GEMINI_BASE_URL    = "https://generativelanguage.googleapis.com";
const GEMINI_TIMEOUT_MS  = 25_000;                        // 25 second timeout

// ── Types ────────────────────────────────────────────────────────────────────
interface GeminiPart {
  text: string;
}

interface GeminiContent {
  role:  "user" | "model";
  parts: GeminiPart[];
}

interface GeminiRequestBody {
  contents:         GeminiContent[];
  generationConfig: {
    maxOutputTokens: number;
    temperature:     number;
    topP:            number;
  };
  safetySettings: Array<{
    category:  string;
    threshold: string;
  }>;
}

/**
 * Send a conversation to Gemini and return the AI's reply as a string.
 *
 * IMPORTANT: This function ALWAYS throws on failure.
 * The caller (hybrid.ts) is responsible for catching and falling back.
 *
 * @param systemPrompt  EcoSwap context + rules (injected as first user message)
 * @param history       Previous conversation turns (last N messages)
 * @param userMessage   The current user message
 */
export async function geminiChat(
  systemPrompt: string,
  history:      Array<{ role: "user" | "assistant"; content: string }>,
  userMessage:  string
): Promise<string> {

  // ── Step 1: Read API key fresh every call ──────────────────────────────────
  // Reading inside the function (not module-level) ensures Next.js has fully
  // loaded env vars before we use them.
  const apiKey = process.env.GEMINI_API_KEY;

  console.log("[Gemini] Checking API key...");
  console.log("[Gemini] Key present:", !!apiKey);
  console.log("[Gemini] Key length:", apiKey?.length ?? 0);

  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error(
      "GEMINI_API_KEY is missing or too short. " +
      "Get a free key at https://aistudio.google.com/app/apikey " +
      "and add it to .env.local as GEMINI_API_KEY=your_key"
    );
  }

  // ── Step 2: Build contents array ───────────────────────────────────────────
  // Gemini does NOT support systemInstruction on all models/versions.
  // The reliable approach: prepend the system prompt as the FIRST user message,
  // followed by a brief "model" acknowledgement to establish the role context.
  const contents: GeminiContent[] = [];

  // Inject system prompt as first user turn
  contents.push({
    role:  "user",
    parts: [{ text: systemPrompt }],
  });

  // Model acknowledges the system context
  contents.push({
    role:  "model",
    parts: [{ text: "Understood. I'm the EcoSwap AI assistant and I'll follow these guidelines." }],
  });

  // Add conversation history (convert "assistant" → "model" for Gemini)
  for (const msg of history) {
    contents.push({
      role:  msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    });
  }

  // Add current user message
  contents.push({
    role:  "user",
    parts: [{ text: userMessage }],
  });

  // ── Step 3: Build request body ─────────────────────────────────────────────
  const requestBody: GeminiRequestBody = {
    contents,
    generationConfig: {
      maxOutputTokens: 1024,   // raised from 500 — prevents half/truncated responses
      temperature:     0.7,    // slightly higher for more natural complete sentences
      topP:            0.95,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT",        threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_HATE_SPEECH",       threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
    ],
  };

  // ── Step 4: Build URL ──────────────────────────────────────────────────────
  const url = `${GEMINI_BASE_URL}/${GEMINI_API_VERSION}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  console.log("[Gemini] Sending request...");
  console.log("[Gemini] URL (masked):", url.replace(apiKey, "***KEY***"));
  console.log("[Gemini] API version:", GEMINI_API_VERSION, "| Model:", GEMINI_MODEL);
  console.log("[Gemini] Turns in context:", contents.length);
  console.log("[Gemini] User message:", userMessage.slice(0, 80));

  // ── Step 5: Make the API call with timeout ─────────────────────────────────
  const ctrl = new AbortController();
  const timeoutId = setTimeout(() => {
    ctrl.abort();
    console.error("[Gemini] Request aborted — exceeded", GEMINI_TIMEOUT_MS / 1000, "seconds");
  }, GEMINI_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      signal:  ctrl.signal,
      body:    JSON.stringify(requestBody),
    });
  } catch (fetchErr: any) {
    clearTimeout(timeoutId);
    const msg = fetchErr?.name === "AbortError"
      ? `Gemini timed out after ${GEMINI_TIMEOUT_MS / 1000}s`
      : `Gemini network error: ${fetchErr?.message ?? String(fetchErr)}`;
    console.error("[Gemini] Fetch failed:", msg);
    throw new Error(msg);
  } finally {
    clearTimeout(timeoutId);
  }

  console.log("[Gemini] HTTP status:", res.status, res.statusText);

  // ── Step 6: Handle HTTP errors ─────────────────────────────────────────────
  if (!res.ok) {
    let errBody: any = {};
    try { errBody = await res.json(); } catch { /* ignore parse error */ }

    const apiMsg  = errBody?.error?.message ?? errBody?.error ?? "Unknown error";
    const apiCode = errBody?.error?.code    ?? res.status;
    const details = errBody?.error?.details ? JSON.stringify(errBody.error.details) : "";

    console.error("[Gemini] API error response:", JSON.stringify(errBody, null, 2));

    throw new Error(
      `Gemini API error ${apiCode}: ${apiMsg}${details ? ` | Details: ${details}` : ""}`
    );
  }

  // ── Step 7: Parse response ─────────────────────────────────────────────────
  let data: any;
  try {
    data = await res.json();
  } catch (parseErr) {
    console.error("[Gemini] Failed to parse response JSON:", parseErr);
    throw new Error("Gemini returned non-JSON response");
  }

  console.log("[Gemini] Raw response keys:", Object.keys(data ?? {}));

  // Handle promptFeedback block (safety filter blocked the prompt)
  if (data?.promptFeedback?.blockReason) {
    const reason = data.promptFeedback.blockReason;
    console.warn("[Gemini] Prompt blocked by safety filter:", reason);
    throw new Error(`Gemini blocked the request (safety: ${reason})`);
  }

  // ── Step 8: Extract text from candidates ──────────────────────────────────
  const candidates = data?.candidates;

  if (!Array.isArray(candidates) || candidates.length === 0) {
    console.error("[Gemini] No candidates in response:", JSON.stringify(data, null, 2));
    throw new Error("Gemini returned no candidates — model may have refused the request");
  }

  const firstCandidate = candidates[0];

  // Check finish reason
  const finishReason = firstCandidate?.finishReason;
  console.log("[Gemini] Finish reason:", finishReason);

  if (finishReason === "SAFETY") {
    throw new Error("Gemini refused the response due to safety filters");
  }
  if (finishReason === "RECITATION") {
    throw new Error("Gemini refused response (recitation policy)");
  }

  // Extract text
  const text: string = firstCandidate?.content?.parts?.[0]?.text ?? "";

  if (!text || text.trim().length === 0) {
    console.error("[Gemini] Empty text in candidate:", JSON.stringify(firstCandidate, null, 2));
    throw new Error("Gemini returned an empty text response");
  }

  console.log("[Gemini] ✅ Success — reply length:", text.length, "chars");
  return text.trim();
}

/**
 * Returns true if GEMINI_API_KEY appears to be configured.
 * Reads env var fresh (not cached module-level) to avoid Next.js env issues.
 */
export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  const configured = !!key && key.trim().length > 10;
  if (!configured) {
    console.warn("[Gemini] isGeminiConfigured() = false — GEMINI_API_KEY missing or too short");
  }
  return configured;
}
