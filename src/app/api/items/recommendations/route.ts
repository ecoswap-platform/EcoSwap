import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { searchParams } = new URL(request.url);
    const limit   = Math.min(parseInt(searchParams.get("limit")  ?? "12"), 30);
    const offset  = parseInt(searchParams.get("offset") ?? "0");
    const userLat = parseFloat(searchParams.get("lat") ?? "0");
    const userLng = parseFloat(searchParams.get("lng") ?? "0");
    const hasLoc  = userLat !== 0 && userLng !== 0;

    const { data: { user } } = await supabase.auth.getUser();

    // Fetch all available items
    const { data: allItems, error } = await supabase
      .from("items")
      .select("id, title, category, condition, urgency, images, location_label, latitude, longitude, views, interested, created_at, owner_id, status, looking_for, description")
      .eq("status", "available")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;

    let interestCategories: string[] = [];
    let swappedCategories:  string[] = [];

    if (user) {
      // Get user's swap history categories
      const { data: swaps } = await supabase
        .from("swap_requests")
        .select("offered_item:items!offered_item_id(category), wanted_item:items!wanted_item_id(category)")
        .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
        .limit(20);
      if (swaps) {
        for (const s of swaps) {
          const cat1 = (s.offered_item as any)?.category;
          const cat2 = (s.wanted_item  as any)?.category;
          if (cat1) swappedCategories.push(cat1.toLowerCase());
          if (cat2) swappedCategories.push(cat2.toLowerCase());
        }
      }

      // Get user's own item categories as interest signal
      const { data: ownItems } = await supabase
        .from("items").select("category").eq("owner_id", user.id).limit(20);
      if (ownItems) interestCategories = ownItems.map((i: any) => i.category?.toLowerCase()).filter(Boolean);
    }

    const now  = Date.now();
    const DAY  = 86_400_000;
    const WEEK = 7 * DAY;

    const scored = (allItems ?? [])
      .filter(item => item.owner_id !== user?.id) // never recommend own items
      .map(item => {
        const catLower = item.category?.toLowerCase() ?? "";

        // 1. Interest score — category affinity from past activity
        let interest = 0;
        if (interestCategories.includes(catLower)) interest += 0.6;
        if (swappedCategories.includes(catLower))  interest += 0.4;

        // 2. Location score — haversine distance to user
        let locScore = 0.5; // default when no location
        if (hasLoc && item.latitude && item.longitude) {
          const R = 6371;
          const dLat = ((item.latitude  - userLat) * Math.PI) / 180;
          const dLng = ((item.longitude - userLng) * Math.PI) / 180;
          const a = Math.sin(dLat/2)**2 +
            Math.cos((userLat*Math.PI)/180) * Math.cos((item.latitude*Math.PI)/180) * Math.sin(dLng/2)**2;
          const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          // Score: <5km=1.0, <20km=0.8, <50km=0.5, else 0.2
          locScore = distKm < 5 ? 1.0 : distKm < 20 ? 0.8 : distKm < 50 ? 0.5 : 0.2;
        }

        // 3. Popularity score — views + interested, normalized 0-1
        const popRaw    = (item.views ?? 0) + (item.interested ?? 0) * 2;
        const popScore  = Math.min(popRaw / 100, 1);

        // 4. Freshness score — newer = higher
        const ageMs     = now - new Date(item.created_at + (item.created_at.endsWith("Z") ? "" : "Z")).getTime();
        const freshScore = ageMs < DAY ? 1.0 : ageMs < WEEK ? 0.7 : ageMs < 30 * DAY ? 0.4 : 0.1;

        // Weighted composite
        const score =
          0.35 * interest +
          0.25 * locScore +
          0.20 * popScore +
          0.20 * freshScore;

        return { ...item, _score: score };
      });

    // Sort by score desc, then by freshness
    scored.sort((a, b) => b._score - a._score || new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const paginated = scored.slice(offset, offset + limit);
    return NextResponse.json({ items: paginated, total: scored.length, hasMore: offset + limit < scored.length });
  } catch (err) {
    return handleApiError(err, { fallback: { items: [], total: 0, hasMore: false }, label: "items/recommendations" });
  }
}