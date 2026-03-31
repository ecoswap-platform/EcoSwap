import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { item_id } = await request.json();
    if (!item_id) return NextResponse.json({ error: "item_id required" }, { status: 400 });
    const { data: existing } = await supabase.from("wishlists").select("id")
      .eq("user_id", user.id).eq("item_id", item_id).maybeSingle();
    const { data: item } = await supabase.from("items").select("interested").eq("id", item_id).single();
    const currentCount = item?.interested ?? 0;
    if (existing) {
      const newCount = Math.max(0, currentCount - 1);
      await supabase.from("items").update({ interested: newCount }).eq("id", item_id);
      await supabase.from("wishlists").delete().eq("id", existing.id);
      return NextResponse.json({ interested: false, count: newCount });
    } else {
      const newCount = currentCount + 1;
      await supabase.from("items").update({ interested: newCount }).eq("id", item_id);
      await supabase.from("wishlists").insert({ user_id: user.id, item_id });
      return NextResponse.json({ interested: true, count: newCount });
    }
  } catch (err) { return handleApiError(err, { fallback: null, label: "items/interested POST" }); }
}