import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { searchParams } = new URL(request.url);

    const category  = searchParams.get("category");
    const urgency   = searchParams.get("urgency");
    const condition = searchParams.get("condition");
    const search    = searchParams.get("search");
    const sort      = searchParams.get("sort") ?? "newest";

    const statusFilter = searchParams.get("status");

    let query = supabase
      .from("items")
      .select("*");

    // Only filter by status if explicitly set; default to available items
    if (statusFilter) {
      query = query.eq("status", statusFilter.toLowerCase());
    } else {
      query = query.eq("status", "available");
    }

    if (category)  query = query.ilike("category", category);
    if (urgency)   query = query.eq("urgency", urgency);
    if (condition) query = query.ilike("condition", condition);

    if (search?.trim()) {
      const stopWords   = ["for","the","is","a","an","of","to","in"];
      const searchWords = search.toLowerCase().trim().split(/\s+/)
        .filter(w => w.length > 2 && !stopWords.includes(w));

      if (searchWords.length > 0) {
        const orFilter = searchWords
          .map(w => `title.ilike.%${w}%,description.ilike.%${w}%,category.ilike.%${w}%`)
          .join(",");
        query = query.or(orFilter);
        const { data, error } = await query;
        if (error) throw error;

        const scored = (data ?? []).map(item => {
          let score = 0;
          for (const w of searchWords) {
            const re = new RegExp(`\\b${w}\\b`, "i");
            if (re.test(item.title))       score += 3;
            if (re.test(item.description)) score += 1;
            if (re.test(item.category))    score += 1;
          }
          return { ...item, _score: score };
        });
        scored.sort((a, b) =>
          b._score - a._score ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        return NextResponse.json(scored, { status: 200 });
      }
    }

    if (sort === "urgent") {
      query = query
        .order("urgency",    { ascending: true })
        .order("created_at", { ascending: false });
    } else if (sort === "popular") {
      query = query.order("views", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json(data ?? [], { status: 200 });
  } catch (err) {
    return handleApiError(err, { fallback: [], label: "items GET" });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized. Please log in to list an item." }, { status: 401 });

    const body = await request.json();
    if (!body.title || !body.category)
      return NextResponse.json({ error: "title and category are required." }, { status: 400 });

    // Enforce 10 active listings limit per user
    const { count: activeCount } = await supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("status", "available");
    if ((activeCount ?? 0) >= 10)
      return NextResponse.json({
        error: "You've reached the limit of 10 active listings. Mark some items as traded or delete them to list more.",
        code: "LISTING_LIMIT_REACHED"
      }, { status: 429 });

    const insertData: Record<string, any> = {
      title:          body.title,
      description:    body.description   ?? "",
      category:       body.category,
      images:         body.images        ?? [],
      owner_id:       user.id,
      urgency:        body.urgency       ?? "medium",
      condition:      body.condition     ?? "good",
      looking_for:    body.lookingFor    ?? "",
      latitude:       body.latitude      ?? null,
      longitude:      body.longitude     ?? null,
      location_label: body.locationLabel ?? null,
      status:         "available",
    };

    // Include distance=0 as fallback in case the DB column still exists with NOT NULL
    // This is safe — distance is now computed client-side from lat/lng
    insertData.distance = 0;

    const { data, error } = await supabase
      .from("items")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      // Log the full Supabase error for debugging
      console.error("[items POST] Supabase error:", error.code, error.message, error.details);
      throw error;
    }
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return handleApiError(err, { fallback: null, label: "items POST" });
  }
}