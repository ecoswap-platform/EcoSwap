/**
 * POST /api/items/report
 * Stores an item report so admin can review it from the admin dashboard.
 */

import { NextRequest, NextResponse } from "next/server";
import { createRouteClient }          from "@/lib/supabase/route-client";
import { createAdminClient }          from "@/lib/supabase/supabase-admin";

const REASONS = [
  "Spam or misleading",
  "Prohibited or illegal item",
  "Inappropriate content",
  "Duplicate listing",
  "Wrong category",
  "Scam or fraud",
  "Other",
] as const;

export async function POST(req: NextRequest) {
  const supabase = createRouteClient(req);
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Must be logged in to report an item" }, { status: 401 });
  }

  const body = await req.json();
  const { itemId, reason, details } = body;

  if (!itemId || !reason) {
    return NextResponse.json({ error: "itemId and reason are required" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Prevent duplicate reports from same user for same item
  const { data: existing } = await admin
    .from("item_reports")
    .select("id")
    .eq("item_id", itemId)
    .eq("reporter_id", user.id)
    .single();

  if (existing) {
    return NextResponse.json({ error: "You have already reported this item" }, { status: 409 });
  }

  // Get item info for context
  const { data: item } = await admin
    .from("items")
    .select("id, title, owner_id")
    .eq("id", itemId)
    .single();

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  // Can't report your own item
  if (item.owner_id === user.id) {
    return NextResponse.json({ error: "You cannot report your own item" }, { status: 400 });
  }

  const { error: insertErr } = await admin
    .from("item_reports")
    .insert({
      item_id:     itemId,
      reporter_id: user.id,
      owner_id:    item.owner_id,
      reason,
      details:     (details ?? "").trim(),
      status:      "pending",   // admin will review
    });

  if (insertErr) {
    // If table doesn't exist yet, give a clear message
    if (insertErr.message?.includes("relation") || insertErr.message?.includes("does not exist")) {
      return NextResponse.json({
        error: "Reports table not set up. Run the SQL migration first.",
        sql: `CREATE TABLE IF NOT EXISTS public.item_reports (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id     UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  owner_id    UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reason      TEXT NOT NULL,
  details     TEXT DEFAULT '',
  status      TEXT DEFAULT 'pending',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(item_id, reporter_id)
);`
      }, { status: 500 });
    }
    console.error("[items/report] insert:", insertErr.message);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }

  return NextResponse.json({ success: true }, { status: 201 });
}

export { REASONS as REPORT_REASONS };
