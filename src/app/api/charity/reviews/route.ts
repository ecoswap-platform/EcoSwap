/**
 * GET  /api/charity/reviews?charityUserId=xxx  — list reviews for a charity (by user ID from URL)
 * POST /api/charity/reviews                    — submit a review
 *
 * The URL param is the USER's UUID (from /charity/[id]).
 * The charity_reviews table has a FK to charities.id (a different UUID).
 * We resolve the charities.id by looking up the auth user's email → charities.email.
 */

import { NextRequest, NextResponse } from "next/server";
import { createRouteClient }          from "@/lib/supabase/route-client";
import { createAdminClient }          from "@/lib/supabase/supabase-admin";

/** Resolve charities.id from a user UUID (auth user id) */
async function getCharityRecordId(admin: ReturnType<typeof createAdminClient>, userUuid: string): Promise<string | null> {
  // Get auth user's email
  const { data: authUser } = await admin.auth.admin.getUserById(userUuid);
  const email = authUser?.user?.email;
  if (!email) return null;

  // Look up charities by email
  const { data: charity } = await admin
    .from("charities")
    .select("id")
    .eq("email", email)
    .single();

  return charity?.id ?? null;
}

export async function GET(req: NextRequest) {
  // Accept both param names for backwards compat
  const charityUserId = req.nextUrl.searchParams.get("charityId") ?? req.nextUrl.searchParams.get("charityUserId");
  if (!charityUserId) {
    return NextResponse.json({ error: "charityId required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const charityRecordId = await getCharityRecordId(admin, charityUserId);

  if (!charityRecordId) {
    return NextResponse.json({ reviews: [], avgRating: 0, total: 0 });
  }

  const { data: reviews, error } = await admin
    .from("charity_reviews")
    .select("id, rating, comment, created_at, reviewer_id")
    .eq("charity_id", charityRecordId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ reviews: [], avgRating: 0, total: 0 });
  }

  // Fetch reviewer names
  const reviewerIds = [...new Set((reviews ?? []).map(r => r.reviewer_id))];
  let reviewerMap: Record<string, { full_name: string; username: string; avatar_url?: string }> = {};

  if (reviewerIds.length > 0) {
    const { data: users } = await admin
      .from("users")
      .select("id, full_name, username, avatar_url")
      .in("id", reviewerIds);
    (users ?? []).forEach(u => { reviewerMap[u.id] = u; });
  }

  const enriched = (reviews ?? []).map(r => ({
    ...r,
    reviewer: reviewerMap[r.reviewer_id] ?? { full_name: "Anonymous", username: "anon" },
  }));

  const total     = enriched.length;
  const avgRating = total > 0
    ? Math.round((enriched.reduce((s, r) => s + r.rating, 0) / total) * 10) / 10
    : 0;

  return NextResponse.json({ reviews: enriched, avgRating, total });
}

export async function POST(req: NextRequest) {
  const supabase = createRouteClient(req);
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Must be logged in to leave a review" }, { status: 401 });
  }

  const body = await req.json();
  // charityId here is the USER uuid from the URL /charity/[id]
  const { charityId: charityUserId, rating, comment } = body;

  if (!charityUserId || !rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "charityId and rating (1-5) are required" }, { status: 400 });
  }

  // Can't review yourself
  if (user.id === charityUserId) {
    return NextResponse.json({ error: "You cannot review your own organisation" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Resolve the charities table record ID from the user UUID
  const charityRecordId = await getCharityRecordId(admin, charityUserId);
  if (!charityRecordId) {
    return NextResponse.json({ error: "Charity not found" }, { status: 404 });
  }

  // Check already reviewed
  const { data: existing } = await admin
    .from("charity_reviews")
    .select("id")
    .eq("charity_id", charityRecordId)
    .eq("reviewer_id", user.id)
    .single();

  if (existing) {
    return NextResponse.json({ error: "You have already reviewed this organisation" }, { status: 409 });
  }

  // Insert review using the correct charities.id FK
  const { data: review, error: insertErr } = await admin
    .from("charity_reviews")
    .insert({
      charity_id:  charityRecordId,   // ← charities.id, not user uuid
      reviewer_id: user.id,
      rating:      Math.round(rating),
      comment:     (comment ?? "").trim(),
    })
    .select()
    .single();

  if (insertErr) {
    console.error("[charity/reviews] insert:", insertErr.message);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }

  // Update cached avg_rating in charities table
  const { data: allRatings } = await admin
    .from("charity_reviews")
    .select("rating")
    .eq("charity_id", charityRecordId);

  if (allRatings && allRatings.length > 0) {
    const avg = allRatings.reduce((s, r) => s + r.rating, 0) / allRatings.length;
    await admin
      .from("charities")
      .update({ avg_rating: Math.round(avg * 10) / 10, review_count: allRatings.length })
      .eq("id", charityRecordId);
  }

  return NextResponse.json({ success: true, review }, { status: 201 });
}
