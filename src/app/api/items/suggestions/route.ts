import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const q = new URL(request.url).searchParams.get("q");
    if (!q) return NextResponse.json([]);
    const words = q.trim().split(/\s+/).filter(Boolean);
    const orFilter = words.map(w => `title.ilike.%${w}%`).join(",");
    const { data, error } = await supabase.from("items").select("id, title")
      .eq("status", "available").or(orFilter).limit(5);
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (err) { return handleApiError(err, { fallback: [], label: "items/suggestions GET" }); }
}