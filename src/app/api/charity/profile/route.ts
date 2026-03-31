/**
 * PATCH /api/charity/profile
 * Updates bio, location, full_name (display name) for the logged-in charity account.
 * Avatar changes are handled separately via /api/users/avatar (same as regular users).
 */

import { NextRequest, NextResponse } from "next/server";
import { createRouteClient }          from "@/lib/supabase/route-client";
import { createAdminClient }          from "@/lib/supabase/supabase-admin";

export async function PATCH(req: NextRequest) {
  const supabase = createRouteClient(req);
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Confirm this user is a charity
  const { data: userRow } = await admin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (userRow?.role !== "charity") {
    return NextResponse.json({ error: "Not a charity account" }, { status: 403 });
  }

  const body = await req.json();
  const { full_name, bio, location } = body;

  // Update users table
  const { error: userErr } = await admin
    .from("users")
    .update({
      ...(full_name  !== undefined && { full_name:  full_name.trim()  }),
      ...(bio        !== undefined && { bio:        bio.trim()        }),
      ...(location   !== undefined && { location:   location.trim()   }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (userErr) {
    console.error("[charity/profile] users update:", userErr.message);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }

  // If name changed, also update charities table
  if (full_name !== undefined) {
    await admin
      .from("charities")
      .update({ charity_name: full_name.trim() })
      .eq("email", user.email ?? "");
  }

  return NextResponse.json({ success: true });
}
