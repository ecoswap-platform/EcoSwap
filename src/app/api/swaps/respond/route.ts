import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";
import { handleApiError } from "@/lib/error-handler";
import { sendSwapAcceptedEmail, sendSwapDeclinedEmail } from "@/lib/resend";

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { swap_request_id, action } = await request.json();
    if (!swap_request_id || !["accepted","declined"].includes(action))
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const { data: swap, error: swapError } = await supabase.from("swap_requests")
      .select("*, offered_item:items!offered_item_id(title), wanted_item:items!wanted_item_id(title)")
      .eq("id", swap_request_id).eq("to_user_id", user.id).single();
    if (swapError || !swap) return NextResponse.json({ error: "Swap request not found" }, { status: 404 });
    if (swap.status !== "pending") return NextResponse.json({ error: "Swap request already responded to" }, { status: 400 });
    const { error: updateError } = await supabase.from("swap_requests").update({ status: action }).eq("id", swap_request_id);
    if (updateError) throw updateError;
    try {
      const admin = createAdminClient();
      const isAccepted = action === "accepted";
      await admin.from("notifications").insert({
        user_id: swap.from_user_id,
        type: isAccepted ? "swap_accepted" : "swap_declined",
        title: isAccepted ? "Swap Request Accepted! 🎉" : "Swap Request Declined",
        body: isAccepted ? "Your swap offer was accepted! You can now arrange the exchange." : "Your swap offer was declined. Try offering something else!",
        data: { swap_request_id, offered_item_title: swap.offered_item?.title, wanted_item_title: swap.wanted_item?.title, responded_by: user.id },
      });
    } catch { /* notification failure is non-fatal */ }

    // ── Email the requester ──────────────────────────────────────────────────
    try {
      const admin2 = createAdminClient();
      const { data: requesterProfile } = await admin2.from("users").select("email, full_name, username").eq("id", swap.from_user_id).single();
      if (requesterProfile?.email) {
        const isAccepted = action === "accepted";
        const emailParams = {
          toEmail:       requesterProfile.email,
          requesterName: requesterProfile.full_name ?? requesterProfile.username ?? "there",
          offeredItem:   swap.offered_item?.title ?? "your item",
          wantedItem:    swap.wanted_item?.title  ?? "the item",
          swapUrl:       `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://ecoswap.in"}/profile?tab=swaps`,
        };
        if (isAccepted) await sendSwapAcceptedEmail(emailParams);
        else            await sendSwapDeclinedEmail(emailParams);
      }
    } catch { /* email failure is non-fatal */ }

    return NextResponse.json({ success: true, status: action });
  } catch (err) { return handleApiError(err, { fallback: null, label: "swaps/respond POST" }); }
}