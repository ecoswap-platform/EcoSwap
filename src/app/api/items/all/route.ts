import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { searchParams } = new URL(request.url);
    const limit  = Math.min(parseInt(searchParams.get("limit")  ?? "12"), 30);
    const offset = parseInt(searchParams.get("offset") ?? "0");
    const sort   = searchParams.get("sort") ?? "newest";

    let query = supabase
      .from("items")
      .select("id, title, category, condition, urgency, images, location_label, latitude, longitude, views, interested, created_at, owner_id, status, looking_for, description")
      .eq("status", "available");

    if (sort === "popular")  query = query.order("views", { ascending: false });
    else if (sort === "urgent") query = query.order("urgency", { ascending: true });
    else query = query.order("created_at", { ascending: false });

    const { data, error } = await query.range(offset, offset + limit - 1);
    if (error) throw error;

    const { count } = await supabase
      .from("items").select("id", { count: "exact", head: true }).eq("status", "available");

    return NextResponse.json({ items: data ?? [], total: count ?? 0, hasMore: offset + limit < (count ?? 0) });
  } catch (err) {
    return handleApiError(err, { fallback: { items: [], total: 0, hasMore: false }, label: "items/all" });
  }
}