/**
 * AI Context Builder — fetches relevant EcoSwap data from Supabase
 * and formats it as a compact string for the LLM system prompt.
 *
 * Designed to:
 * - Pull items matching keywords from the user message
 * - Optionally sort by proximity (supports future ML geolocation model)
 * - Keep the context small (< 2000 chars) to avoid large prompts
 */

import { createAdminClient } from "@/lib/supabase/supabase-admin";

export interface AiItem {
  id: string;
  title: string;
  category: string;
  condition: string;
  urgency: string;
  status: string;
  images: string[];
  latitude?: number | null;
  longitude?: number | null;
  location_label?: string | null;
  description?: string;
}

// Keywords to ignore when building search queries
const STOP_WORDS = new Set([
  "i","me","my","want","need","have","the","for","can","do","any","show",
  "swap","find","like","get","give","offer","looking","would","could","what",
  "please","help","tell","about","some","with","from","this","that","item",
  "items","thing","things","available","list","good","new","old","something",
]);

/**
 * Extract meaningful search keywords from user message.
 */
function extractKeywords(message: string): string[] {
  return message
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w))
    .slice(0, 6); // max 6 keywords
}

/**
 * Haversine distance in km — used for proximity sorting
 * (works with both browser geolocation and ML geolocation model)
 */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Fetch items from Supabase that match the user's message intent.
 *
 * @param message     Raw user message text
 * @param userLat     User latitude (browser GPS or ML model output)
 * @param userLng     User longitude (browser GPS or ML model output)
 * @param maxItems    Max items to include in context (default 10)
 */
export async function fetchItemsForAiContext(
  message: string,
  userLat?: number,
  userLng?: number,
  maxItems = 10
): Promise<{ items: AiItem[]; contextString: string }> {
  const keywords = extractKeywords(message);

  let items: AiItem[] = [];

  try {
    const admin = createAdminClient();

    // Build OR filter from keywords
    if (keywords.length > 0) {
      const orFilter = keywords
        .map(k => `title.ilike.%${k}%,description.ilike.%${k}%,category.ilike.%${k}%`)
        .join(",");

      const { data: keywordItems } = await admin
        .from("items")
        .select("id, title, category, condition, urgency, status, images, latitude, longitude, location_label, description")
        .eq("status", "available")
        .or(orFilter)
        .limit(maxItems * 2); // fetch extra for proximity sorting

      items = keywordItems ?? [];
    }

    // If no keyword match, fall back to recent available items
    if (items.length === 0) {
      const { data: recent } = await admin
        .from("items")
        .select("id, title, category, condition, urgency, status, images, latitude, longitude, location_label, description")
        .eq("status", "available")
        .order("created_at", { ascending: false })
        .limit(maxItems);

      items = recent ?? [];
    }

    // Sort by proximity if user coordinates provided
    // Supports both browser GPS and ML geolocation model output
    if (userLat && userLng && items.length > 0) {
      items = items
        .map(item => ({
          ...item,
          _distance: item.latitude && item.longitude
            ? haversineKm(userLat, userLng, item.latitude, item.longitude)
            : 9999,
        }))
        .sort((a: any, b: any) => a._distance - b._distance)
        .slice(0, maxItems);
    } else {
      items = items.slice(0, maxItems);
    }

    // Build compact context string for the LLM
    const contextString = items.length > 0
      ? items.map((item, i) =>
          `${i + 1}. [ID:${item.id}] ${item.title} | ${item.category} | ${item.condition} | Urgency:${item.urgency}` +
          (item.location_label ? ` | Location:${item.location_label}` : "") +
          (item.description ? ` | "${item.description.slice(0, 80)}"` : "")
        ).join("\n")
      : "No matching items found.";

    return { items, contextString };
  } catch (err: any) {
    console.error("[AI Context] Supabase fetch failed:", err?.message);
    return { items: [], contextString: "Could not load items from database." };
  }
}

/**
 * Format items for structured JSON response in the AI message.
 * The frontend parses ITEMS_JSON:[...] to render item cards.
 */
export function formatItemsAsJson(items: AiItem[]): string {
  if (!items.length) return "";
  const cards = items.slice(0, 6).map(item => ({
    id: item.id,
    title: item.title,
    category: item.category,
    condition: item.condition,
    urgency: item.urgency,
    image: item.images?.[0] ?? null,
  }));
  return `\nITEMS_JSON:${JSON.stringify(cards)}`;
}
