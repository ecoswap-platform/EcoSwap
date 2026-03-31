/**
 * GET /api/charity/status
 *
 * Returns the charity approval status for the currently logged-in user.
 * Uses role='charity' from public.users + the charities table.
 * Called after login to decide which screen to show.
 *
 * Response:
 *   { isCharity: false }                               — regular user
 *   { isCharity: true, status: "PENDING",  ... }       — awaiting approval
 *   { isCharity: true, status: "ACTIVE",   ... }       — approved
 *   { isCharity: true, status: "REJECTED", ... }       — rejected
 */

import { NextRequest, NextResponse } from "next/server";
import { createRouteClient }          from "@/lib/supabase/route-client";
import { createAdminClient }          from "@/lib/supabase/supabase-admin";

export async function GET(req: NextRequest) {
  const supabase = createRouteClient(req);
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ isCharity: false }, { status: 200 });
  }

  // First check: is this user's role = 'charity' in users table?
  const admin = createAdminClient();
  const { data: userRow } = await admin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!userRow || userRow.role !== "charity") {
    return NextResponse.json({ isCharity: false }, { status: 200 });
  }

  // Get charity record by email
  const { data: charity } = await admin
    .from("charities")
    .select("id, charity_name, status, is_active, created_at")
    .eq("email", user.email ?? "")
    .single();

  if (!charity) {
    // role=charity but no charities row — edge case, treat as pending
    return NextResponse.json({
      isCharity: true, status: "PENDING", isActive: false, charityName: user.user_metadata?.full_name ?? "",
    }, { status: 200 });
  }

  return NextResponse.json({
    isCharity:   true,
    charityId:   charity.id,
    charityName: charity.charity_name,
    status:      charity.status,     // PENDING | ACTIVE | REJECTED
    isActive:    charity.is_active,
    createdAt:   charity.created_at,
  }, { status: 200 });
}
