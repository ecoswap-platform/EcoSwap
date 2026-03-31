import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";

/**
 * POST /api/swaps/complete
 *
 * Escrow-style dual-confirmation model:
 *   - First call:  sets confirmed_from OR confirmed_to = true.
 *                  Sends a notification to the partner asking them to confirm.
 *                  Returns { status: "waiting", waiting_for: "partner_name" }
 *   - Second call: BOTH flags are now true → triggers full completion:
 *                  items → traded, total_swaps++, reviews inserted, final notifications.
 *                  Returns { status: "completed" }
 *
 * This prevents either party from unilaterally marking the swap done.
 *
 * DB columns required (run once in Supabase SQL editor):
 *   ALTER TABLE swap_requests
 *     ADD COLUMN IF NOT EXISTS confirmed_from BOOLEAN DEFAULT FALSE,
 *     ADD COLUMN IF NOT EXISTS confirmed_to   BOOLEAN DEFAULT FALSE;
 */
export async function POST(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const { swap_id, rating, comment } = body;
  if (!swap_id) return NextResponse.json({ error: "swap_id required" }, { status: 400 });

  let admin: ReturnType<typeof createAdminClient>;
  try { admin = createAdminClient(); }
  catch { return NextResponse.json({ error: "Server config error" }, { status: 500 }); }

  // ── Fetch swap ──────────────────────────────────────────────────────────────
  const { data: swap, error: fetchErr } = await admin
    .from("swap_requests")
    .select("id, status, from_user_id, to_user_id, offered_item_id, wanted_item_id, confirmed_from, confirmed_to")
    .eq("id", swap_id).single();

  if (fetchErr || !swap) return NextResponse.json({ error: "Swap not found" }, { status: 404 });
  if (swap.from_user_id !== user.id && swap.to_user_id !== user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (swap.status !== "accepted")
    return NextResponse.json({ error: "Swap is not in accepted state" }, { status: 400 });

  const isFrom     = swap.from_user_id === user.id;
  const partnerId  = isFrom ? swap.to_user_id : swap.from_user_id;
  const myField    = isFrom ? "confirmed_from" : "confirmed_to";
  const theirField = isFrom ? "confirmed_to"   : "confirmed_from";

  // Already confirmed by this user?
  if (swap[myField]) {
    return NextResponse.json({ error: "You have already confirmed this swap" }, { status: 400 });
  }

  // ── Fetch both user names for notifications ─────────────────────────────────
  const { data: me }      = await admin.from("users").select("full_name, username").eq("id", user.id).single();
  const { data: partner } = await admin.from("users").select("full_name, username").eq("id", partnerId).single();
  const myName      = me?.full_name      || me?.username      || "Your swap partner";
  const partnerName = partner?.full_name || partner?.username || "Your swap partner";

  // ── Mark this user's confirmation ──────────────────────────────────────────
  await admin.from("swap_requests").update({ [myField]: true }).eq("id", swap_id);

  // Insert this user's review immediately — don't wait for partner to confirm
  if (rating) {
    const { error: reviewErr } = await admin.from("reviews").insert({
      reviewer_id: user.id,
      reviewee_id: partnerId,
      swap_id,
      rating:  Number(rating),
      comment: String(comment ?? "").trim(),
    });

    if (!reviewErr) {
      // Recalculate partner's running-average rating right away
      const { data: allReviews } = await admin.from("reviews").select("rating").eq("reviewee_id", partnerId);
      if (allReviews?.length) {
        const avg = allReviews.reduce((a: number, r: any) => a + r.rating, 0) / allReviews.length;
        await admin.from("users").update({ rating: avg }).eq("id", partnerId);
      }
    }
  }

  const partnerAlsoConfirmed = swap[theirField] === true;

  if (!partnerAlsoConfirmed) {
    // ── FIRST confirmation — notify partner to confirm their side ───────────
    await admin.from("notifications").insert({
      user_id: partnerId,
      type:    "swap_confirm_request",
      title:   `${myName} confirmed the swap!`,
      body:    `${myName} has confirmed the exchange. Please confirm your side to complete the swap.`,
      data:    { swap_id, confirmer_id: user.id, confirmer_name: myName },
      is_read: false,
    });

    return NextResponse.json({
      status:       "waiting",
      waiting_for:  partnerName,
      message:      `Your confirmation was recorded. Waiting for ${partnerName} to confirm their side.`,
    });
  }

  // ── BOTH confirmed — trigger full completion ────────────────────────────────
  // 1. Mark swap as completed
  await admin.from("swap_requests").update({ status: "completed", confirmed_from: true, confirmed_to: true }).eq("id", swap_id);

  // 2. Mark both items as traded
  await admin.from("items").update({ status: "traded" }).eq("id", swap.offered_item_id);
  await admin.from("items").update({ status: "traded" }).eq("id", swap.wanted_item_id);

  // 3. Increment total_swaps on both users
  const { data: myReviews }      = await admin.from("reviews").select("id").eq("reviewee_id", user.id);
  const { data: partnerReviews } = await admin.from("reviews").select("id").eq("reviewee_id", partnerId);
  await admin.from("users").update({ total_swaps: (myReviews?.length ?? 0) + 1 }).eq("id", user.id);
  await admin.from("users").update({ total_swaps: (partnerReviews?.length ?? 0) }).eq("id", partnerId);

  // 4. Notify partner — swap is fully done
  await admin.from("notifications").insert({
    user_id: partnerId,
    type:    "swap_completed",
    title:   "Swap completed!",
    body:    `${myName} confirmed. Your swap is officially done!${rating ? ` They left a ${rating}-star review.` : ""}`,
    data:    { swap_id, reviewer_id: user.id, reviewer_name: myName, rating: Number(rating ?? 0) },
    is_read: false,
  });

  return NextResponse.json({ status: "completed", reviewer_name: myName });
}
