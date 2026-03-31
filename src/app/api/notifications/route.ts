import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { createAdminClient } from "@/lib/supabase/supabase-admin";

/**
 * DELETE /api/notifications
 * Body: { ids: string[] }   — delete specific IDs
 * Body: { all: true }       — delete all for the authenticated user
 *
 * Uses admin client to bypass RLS — the user is still verified via their
 * session cookie before any deletion happens.
 */
export async function DELETE(request: NextRequest) {
  const supabase = createRouteClient(request);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const admin = createAdminClient();

  try {
    if (body.all === true) {
      // Delete ALL notifications for this user
      const { error } = await admin
        .from("notifications")
        .delete()
        .eq("user_id", user.id);
      if (error) throw error;
      return NextResponse.json({ deleted: "all" });
    }

    const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
    if (!ids.length) return NextResponse.json({ error: "ids array required" }, { status: 400 });

    // Verify all requested IDs belong to this user before deleting
    const { error } = await admin
      .from("notifications")
      .delete()
      .in("id", ids)
      .eq("user_id", user.id); // safety: only delete own notifications
    if (error) throw error;

    return NextResponse.json({ deleted: ids.length });
  } catch (err: any) {
    console.error("Notification delete error:", err);
    return NextResponse.json({ error: err.message ?? "Delete failed" }, { status: 500 });
  }
}
