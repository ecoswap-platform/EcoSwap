import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { swap_id, rating, comment } = await request.json();
    if (!swap_id || !rating)
      return NextResponse.json({ error: "swap_id and rating required" }, { status: 400 });

    // Verify user is part of this swap
    const { data: swap } = await supabase
      .from("swap_requests")
      .select("id, from_user_id, to_user_id")
      .eq("id", swap_id).single();

    if (!swap) return NextResponse.json({ error: "Swap not found" }, { status: 404 });
    if (swap.from_user_id !== user.id && swap.to_user_id !== user.id)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Check not already reviewed
    const { data: existing } = await supabase
      .from("reviews")
      .select("id").eq("swap_id", swap_id).eq("reviewer_id", user.id).single();
    if (existing) return NextResponse.json({ error: "Already reviewed" }, { status: 409 });

    const admin     = getAdminClient() ?? supabase;
    const partnerId = swap.from_user_id === user.id ? swap.to_user_id : swap.from_user_id;

    // Save review
    const { error: reviewErr } = await admin.from("reviews").insert({
      reviewer_id: user.id,
      reviewee_id: partnerId,
      swap_id,
      rating:  Number(rating),
      comment: String(comment ?? "").trim(),
    });
    if (reviewErr) throw new Error(reviewErr.message);

    // Recalculate partner avg rating
    const { data: allReviews } = await admin
      .from("reviews").select("rating").eq("reviewee_id", partnerId);
    if (allReviews && allReviews.length > 0) {
      const avg = allReviews.reduce((a: number, r: any) => a + r.rating, 0) / allReviews.length;
      await admin.from("users")
        .update({ rating: avg, total_swaps: allReviews.length }).eq("id", partnerId);
    }

    // Notify partner
    const { data: me } = await admin
      .from("users").select("full_name, username").eq("id", user.id).single();
    const myName = me?.full_name || me?.username || "Your swap partner";

    await admin.from("notifications").insert({
      user_id:  partnerId,
      type:     "swap_completed",
      title:    "You received a review! ⭐",
      body:     `${myName} left you a ${rating}⭐ review for your swap.`,
      data: { swap_id, reviewer_id: user.id, rating: Number(rating) },
      is_read: false,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return handleApiError(err, { fallback: null, label: "swaps/review-only" });
  }
}