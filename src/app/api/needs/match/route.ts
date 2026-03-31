import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

// ---------------------------------------------------------------------------
// TF-IDF Match Engine — pure TypeScript, zero npm dependencies
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set([
    "a", "an", "the", "is", "in", "on", "at", "of", "to", "for", "and", "or", "but",
    "i", "my", "me", "we", "it", "its", "this", "that", "with", "by", "from", "up",
    "need", "want", "looking", "have", "get", "got", "can", "could", "please",
]);

/** Tokenise, lowercase, strip stop-words */
function tokenise(text: string): string[] {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

/** Term-frequency map: token → count/total */
function termFreq(tokens: string[]): Map<string, number> {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    const total = tokens.length || 1;
    tf.forEach((v, k) => tf.set(k, v / total));
    return tf;
}

/**
 * Compute a TF-IDF similarity score (0–1) between a need and one item.
 *   needWeightedTokens: tokens extracted from need with field-weight repetition
 *   itemTokens: tokens from item
 *   idf: global IDF map built from all items corpus
 */
function tfidfScore(
    needTf: Map<string, number>,
    itemTf: Map<string, number>,
    idf: Map<string, number>,
): number {
    let score = 0;
    let norm = 0;
    for (const [term, nTf] of needTf) {
        const idfVal = idf.get(term) ?? 0;
        const needVal = nTf * idfVal;
        const itemVal = (itemTf.get(term) ?? 0) * idfVal;
        score += needVal * itemVal;
        norm += needVal ** 2;
    }
    return norm === 0 ? 0 : Math.min(score / Math.sqrt(norm), 1);
}

/** Haversine distance in km */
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

// ---------------------------------------------------------------------------
// Route Handler
// ---------------------------------------------------------------------------

/**
 * GET /api/needs/match?needId=<uuid>&lat=<float>&lng=<float>
 *
 * Returns ranked list of available items matching a posted need.
 * Scoring:
 *   45% TF-IDF keyword relevance
 *   30% Location proximity (haversine)
 *   15% Popularity (views + interested)
 *   10% Freshness (age)
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createRouteClient(request);
        const { searchParams } = new URL(request.url);

        const needId = searchParams.get("needId");
        const userLat = parseFloat(searchParams.get("lat") ?? "0");
        const userLng = parseFloat(searchParams.get("lng") ?? "0");
        const hasLoc = userLat !== 0 && userLng !== 0;

        if (!needId)
            return NextResponse.json({ error: "needId is required" }, { status: 400 });

        // 1. Fetch the need
        const { data: need, error: needErr } = await supabase
            .from("needs")
            .select("*")
            .eq("id", needId)
            .single();
        if (needErr || !need)
            return NextResponse.json({ error: "Need not found" }, { status: 404 });

        // 2. Fetch available items (max 500 for scoring)
        const { data: items, error: itemsErr } = await supabase
            .from("items")
            .select(
                "id, title, description, category, condition, urgency, images, " +
                "location_label, latitude, longitude, views, interested, created_at, owner_id, status, looking_for"
            )
            .eq("status", "available")
            .order("created_at", { ascending: false })
            .limit(500);
        if (itemsErr) throw itemsErr;

        const allItems = (items ?? []) as any[];

        // 3. Build weighted need tokens (title ×3, category ×2, description ×1)
        const needRawTokens = [
            ...Array(3).fill(null).flatMap(() => tokenise(need.title)),
            ...Array(2).fill(null).flatMap(() => tokenise(need.category ?? "")),
            ...tokenise(need.description ?? ""),
        ];
        const needTf = termFreq(needRawTokens);

        // 5. Build IDF from all items (document = title+category+description)
        const N = allItems.length || 1;
        const df = new Map<string, number>(); // how many items contain this term
        const itemTokensList: Map<string, number>[] = allItems.map((item: any) => {
            const tokens = [
                ...Array(3).fill(null).flatMap(() => tokenise(item.title ?? "")),
                ...Array(2).fill(null).flatMap(() => tokenise(item.category ?? "")),
                ...tokenise(item.description ?? ""),
            ];
            const tf = termFreq(tokens);
            tf.forEach((_, term) => df.set(term, (df.get(term) ?? 0) + 1));
            return tf;
        });
        // IDF = log((N + 1) / (df + 1)) + 1  (smoothed)
        const idf = new Map<string, number>();
        df.forEach((count, term) => idf.set(term, Math.log((N + 1) / (count + 1)) + 1));

        // Use need's location if user coords not provided
        const effLat = hasLoc ? userLat : (need.latitude ?? 0);
        const effLng = hasLoc ? userLng : (need.longitude ?? 0);
        const effHasLoc = hasLoc || (need.latitude != null && need.longitude != null);

        // 6. Determine the "Expansion Tier" based on best available distance
        // Tier 1: Local (<10km), Tier 2: Regional (<50km), Tier 3: Global (Anywhere)
        let bestDist = Infinity;
        const itemsWithDist = allItems.map((item, idx) => {
            let distKm: number | null = null;
            if (effHasLoc && item.latitude != null && item.longitude != null) {
                distKm = haversineKm(effLat, effLng, item.latitude, item.longitude);
                if (distKm < bestDist) bestDist = distKm;
            }
            return { item, distKm, idx };
        });

        let expansionTier: "local" | "regional" | "global" = "global";
        if (bestDist <= 10) expansionTier = "local";
        else if (bestDist <= 50) expansionTier = "regional";

        const now = Date.now();
        const DAY = 86_400_000;
        const WEEK = 7 * DAY;

        // 7. Score each item based on tier
        const scored = itemsWithDist
            .map(({ item, distKm, idx }) => {
                // --- TF-IDF ---
                const tfidf = tfidfScore(needTf, itemTokensList[idx], idf);

                // --- Tier-Based Distance Scoring ---
                let locScore = 0.5;
                let distWeight = 0.30;
                let isGlobalMatch = false;

                if (distKm !== null) {
                    if (expansionTier === "local") {
                        // Priority 1: High distance penalty if > 15km
                        locScore = distKm <= 10 ? 1.0 - (distKm / 10) * 0.3 : 0.2;
                    } else if (expansionTier === "regional") {
                        // Priority 2: Expanded to 50km
                        locScore = distKm <= 50 ? 0.8 - (distKm / 50) * 0.4 : 0.1;
                    } else {
                        // Priority 3: Global (Semantic only)
                        locScore = 0.1;
                        distWeight = 0.05; // Distance barely matters now
                        isGlobalMatch = true;
                    }
                } else {
                    // No location data on item
                    isGlobalMatch = true;
                    distWeight = 0.05;
                }

                // --- Semantic "Anti-Gravity" Override ---
                // Perfect matches (>0.85) always get a distance boost regardless of tier
                if (tfidf > 0.85) {
                    locScore = Math.max(locScore, 0.8);
                }

                // --- Composite score ---
                // FinalScore = (Stfidf * 0.45) + (Sdist * distWeight) + (Spop * 0.15) + (Sfresh * 0.10)
                const ageMs = now - new Date(
                    item.created_at.endsWith("Z") ? item.created_at : item.created_at + "Z"
                ).getTime();
                const score =
                    (tfidf * 0.45) +
                    (locScore * distWeight) +
                    ((Math.min(((item.views ?? 0) + (item.interested ?? 0) * 2) / 100, 1)) * 0.15) +
                    ((ageMs < DAY ? 1.0 : ageMs < WEEK ? 0.7 : ageMs < 30 * DAY ? 0.4 : 0.1) * 0.10);

                // Convert tfidf 0-1 to matchPct 0-100
                const matchPct = Math.round(Math.min(tfidf * 120, 100));

                // Only show items with some relevance
                if (tfidf < 0.05 && !isGlobalMatch) return null;
                if (tfidf < 0.15 && isGlobalMatch) return null;

                return {
                    ...item,
                    _score: score,
                    _matchPct: matchPct,
                    _distKm: distKm,
                    is_global_match: isGlobalMatch,
                    expansion_tier: expansionTier
                };
            })
            .filter(Boolean) as any[];

        // 7. Sort by score desc
        scored.sort((a, b) => b._score - a._score);

        return NextResponse.json({
            need,
            items: scored.slice(0, 30),
            total: scored.length,
            expansionTier
        });
    } catch (err) {
        return handleApiError(err, {
            fallback: { need: null, items: [], total: 0 },
            label: "needs/match GET",
        });
    }
}
