import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ wishlisted: false });
    const itemId = request.nextUrl.searchParams.get("item_id");
    if (!itemId) return NextResponse.json({ wishlisted: false });
    const { data } = await supabase.from("wishlists").select("id")
      .eq("user_id", user.id).eq("item_id", itemId).maybeSingle();
    return NextResponse.json({ wishlisted: !!data });
  } catch (err) {
    if ((err as any)?.name === "AbortError") return NextResponse.json({ wishlisted: false });
    return handleApiError(err, { fallback: { wishlisted: false }, label: "wishlist GET" });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { item_id } = await request.json();
    if (!item_id) return NextResponse.json({ error: "item_id required" }, { status: 400 });
    const { data: existing } = await supabase.from("wishlists").select("id")
      .eq("user_id", user.id).eq("item_id", item_id).maybeSingle();
    if (existing) {
      await supabase.from("wishlists").delete().eq("id", existing.id);
      return NextResponse.json({ wishlisted: false });
    } else {
      await supabase.from("wishlists").insert({ user_id: user.id, item_id });
      return NextResponse.json({ wishlisted: true });
    }
  } catch (err) { return handleApiError(err, { fallback: null, label: "wishlist POST" }); }
}