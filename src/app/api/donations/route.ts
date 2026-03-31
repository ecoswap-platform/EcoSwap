import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const urgency  = searchParams.get("urgency");
    const ownerId  = searchParams.get("owner_id");
    const all      = searchParams.get("all"); // if "true", skip status filter
    const status   = all ? null : (searchParams.get("status") ?? "active");
    const search   = searchParams.get("search");

    let query = supabase.from("donation_campaigns").select("*")
      .order("created_at", { ascending: false });
    if (status)   query = query.eq("status", status);
    if (ownerId)  query = query.eq("owner_id", ownerId);
    if (category) query = query.ilike("category", category);
    if (urgency)  query = query.eq("urgency", urgency);
    if (search?.trim()) {
      const t = `%${search.trim()}%`;
      query = query.or(`title.ilike.${t},description.ilike.${t},category.ilike.${t}`);
    }
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data ?? [], { status: 200 });
  } catch (err) {
    return handleApiError(err, { fallback: [], label: "donations GET" });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
    const body = await request.json();
    if (!body.title)
      return NextResponse.json({ error: "title is required." }, { status: 400 });
    if (!Array.isArray(body.items) || body.items.length === 0)
      return NextResponse.json({ error: "At least one item requirement is needed." }, { status: 400 });

    // Enforce 10 active campaigns limit per user
    const { count: campCount } = await supabase
      .from("donation_campaigns")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("status", "active");
    if ((campCount ?? 0) >= 10)
      return NextResponse.json({
        error: "You've reached the limit of 10 active campaigns. Fulfill or delete existing ones to create more.",
        code: "CAMPAIGN_LIMIT_REACHED"
      }, { status: 429 });
    const { data, error } = await supabase.from("donation_campaigns").insert({
      owner_id:     user.id,
      title:        body.title,
      description:  body.description  ?? "",
      category:     body.category     ?? "General",
      urgency:      body.urgency      ?? "medium",
      location:     body.location     ?? "",
      latitude:     body.latitude     ?? null,
      longitude:    body.longitude    ?? null,
      image_url:    body.image_url    ?? "",
      images:       body.images       ?? [],
      certificates: body.certificates ?? [],
      items:        body.items,
      status:       "active",
    }).select().single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return handleApiError(err, { fallback: null, label: "donations POST" });
  }
}