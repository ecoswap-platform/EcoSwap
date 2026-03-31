import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { searchParams } = new URL(request.url);
    const limit  = Math.min(parseInt(searchParams.get("limit")  ?? "12"), 30);
    const offset = parseInt(searchParams.get("offset") ?? "0");

    const { data, error } = await supabase
      .from("items")
      .select("id, title, category, condition, urgency, images, location_label, latitude, longitude, views, interested, created_at, owner_id, status, looking_for, description")
      .eq("status", "available")
      .order("interested", { ascending: false })
      .order("views",      { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    const { count } = await supabase
      .from("items").select("id", { count: "exact", head: true }).eq("status", "available");

    return NextResponse.json({ items: data ?? [], total: count ?? 0, hasMore: offset + limit < (count ?? 0) });
  } catch (err) {
    return handleApiError(err, { fallback: { items: [], total: 0, hasMore: false }, label: "items/popular" });
  }
}