import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";
import { handleApiError } from "@/lib/error-handler";
import { sendSwapRequestEmail } from "@/lib/resend";

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { offered_item_id, wanted_item_id, message } = await request.json();
    if (!offered_item_id || !wanted_item_id)
      return NextResponse.json({ error: "offered_item_id and wanted_item_id are required" }, { status: 400 });
    const { data: wantedItem, error: itemError } = await supabase.from("items")
      .select("id, title, owner_id").eq("id", wanted_item_id).single();
    if (itemError || !wantedItem) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    if (wantedItem.owner_id === user.id) return NextResponse.json({ error: "You cannot swap with yourself" }, { status: 400 });
    const { data: offeredItem } = await supabase.from("items").select("id, title").eq("id", offered_item_id).single();
    const { data: senderProfile } = await supabase.from("users").select("full_name, username").eq("id", user.id).single();
    const senderName = senderProfile?.full_name ?? senderProfile?.username ?? "Someone";
    const { data: swapRequest, error: swapError } = await supabase.from("swap_requests").insert({
      from_user_id: user.id, to_user_id: wantedItem.owner_id,
      offered_item_id, wanted_item_id, message: message ?? null, status: "pending",
    }).select().single();
    if (swapError) throw swapError;
    try {
      const admin = createAdminClient();
      await admin.from("notifications").insert({
        user_id: wantedItem.owner_id, type: "swap_request",
        title: `${senderName} wants to swap! 🔄`,
        body: `They want your "${wantedItem.title}" in exchange for their item.`,
        data: { swap_request_id: swapRequest.id, from_user_id: user.id, from_user_name: senderName,
          offered_item_id, offered_item_title: offeredItem?.title ?? "an item",
          wanted_item_id, wanted_item_title: wantedItem.title },
      });
    } catch { /* notification failure is non-fatal */ }

    // ── Email the recipient ──────────────────────────────────────────────────
    try {
      const admin2 = createAdminClient();
      const { data: recipientProfile } = await admin2.from("users").select("email").eq("id", wantedItem.owner_id).single();
      if (recipientProfile?.email) {
        await sendSwapRequestEmail({
          toEmail:     recipientProfile.email,
          senderName,
          offeredItem: offeredItem?.title ?? "an item",
          wantedItem:  wantedItem.title,
          swapMessage: message ?? "No message provided.",
          swapUrl:     `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://ecoswap.in"}/profile?tab=swaps`,
        });
      }
    } catch { /* email failure is non-fatal */ }

    return NextResponse.json({ success: true, swap_request: swapRequest }, { status: 201 });
  } catch (err) { return handleApiError(err, { fallback: null, label: "swaps/send POST" }); }
}