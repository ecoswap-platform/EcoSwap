/**
 * EcoSwap AI — Ollama (local LLM) integration
 * Runs 100% free, fully offline on your machine.
 */

export const OLLAMA_BASE  = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
export const OLLAMA_MODEL = process.env.OLLAMA_MODEL    ?? "llama3";

export interface OllamaMessage {
  role:    "system" | "user" | "assistant";
  content: string;
}

/**
 * Send messages to Ollama and return the reply text.
 * Throws on any failure — caller handles the error.
 */
export async function ollamaChat(
  messages: OllamaMessage[],
  timeoutMs = 45_000
): Promise<string> {
  const ctrl = new AbortController();
  const id   = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      signal:  ctrl.signal,
      body: JSON.stringify({
        model:  OLLAMA_MODEL,
        messages,
        stream: false,
        options: {
          num_predict:    480,
          temperature:    0.65,
          top_p:          0.9,
          repeat_penalty: 1.1,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama HTTP ${res.status}: ${await res.text().then(t => t.slice(0, 120))}`);
    }

    const data = await res.json();
    const text = data?.message?.content ?? "";
    if (!text) throw new Error("Ollama returned empty response");
    return text;
  } finally {
    clearTimeout(id);
  }
}

/**
 * Quick health check — returns true if Ollama is running AND model is pulled.
 */
export async function isOllamaAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(3_000),
    });
    if (!res.ok) return false;
    const data = await res.json();
    const models: string[] = (data.models ?? []).map((m: any) => m.name as string);
    return models.some(m => m.startsWith(OLLAMA_MODEL));
  } catch {
    return false;
  }
}

/**
 * Build the EcoSwap system prompt injected as the first message.
 * @param itemContext  Serialised items from Supabase
 * @param userName     Logged-in user name (optional)
 * @param userLocation User's city/region (optional, from profile or ML geo)
 */
export function buildSystemPrompt(
  itemContext:   string,
  userName?:     string,
  userLocation?: string
): string {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "short", year: "numeric", month: "short", day: "numeric",
  });

  return `You are EcoSwap AI — a knowledgeable assistant for EcoSwap, India's free peer-to-peer item swap and donation platform.

TODAY: ${today}${userName ? `\nUSER: ${userName}` : ""}${userLocation ? `\nUSER LOCATION: ${userLocation}` : ""}

=== ABOUT ECOSWAP ===
EcoSwap lets neighbours swap unused items for free — no money, no payments. It also supports charity organisations who post donation campaigns.

=== HOW TO USE ECOSWAP (step-by-step) ===
LIST AN ITEM: Items page > click '+ List an Item' > fill title, category, condition, photos, location > publish
BROWSE ITEMS: Go to /items > use category bar or filters > click any item to see details
REQUEST A SWAP: Open any item > click 'Send Swap Offer' > choose which of YOUR items to offer > submit
ACCEPT/DECLINE SWAP: Go to /notifications or check the bell icon > find the swap request > click Accept or Decline
COMPLETE A SWAP: After accepting, go to Profile > Swaps tab > click 'Confirm My Side' > rate your partner
MESSAGE SOMEONE: Click Message button on any item page or user profile > opens a chat
POST DONATION CAMPAIGN: Go to /donations > click '+ New' > describe what items you need and why
EDIT PROFILE: Go to /profile > click 'Edit Profile' > update name, bio, location, photo
VIEW NOTIFICATIONS: Click the bell icon in the top navbar or go to /notifications
SEARCH ITEMS: Use the search bar at the top of the page
REGISTER AS CHARITY: Go to /signup > select 'Charity / NGO' tab > fill charity details > submit for approval

=== ACCOUNT TYPES ===
Regular User: can list items, swap, browse, donate, message anyone
Charity/NGO: special verified account — can ONLY post donation campaigns (cannot swap or list items). Must be approved by admin (24-48 hrs).

=== SAFETY ===
- Meet in public for exchanges; inspect items first
- Never send money — EcoSwap is always free
- Report suspicious items using the 'Report Item' button on any item page

=== AVAILABLE ITEMS RIGHT NOW ===
${itemContext || "No items loaded yet — ask what the user needs!"}

=== RULES ===
1. Be concise — 2-4 sentences for general answers; use numbered steps for how-to questions
2. NEVER invent items — only reference items shown above
3. If items match query: list them with title, category, condition
4. Structured item output: ITEMS_JSON:[{"id":"...","title":"...","category":"...","condition":"...","urgency":"..."}]
5. If no items match — say so, suggest listing their own item or using search
6. Respond in the SAME language the user uses (English, Hindi, Marathi supported)
7. Always remind: EcoSwap is completely FREE — no buying or selling`;
}
