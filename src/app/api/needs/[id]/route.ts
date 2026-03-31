import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

/**
 * DELETE /api/needs/[id]
 * Soft-deletes a need (sets status = 'deleted'). Auth + ownership check.
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = createRouteClient(request);
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        // Verify ownership before updating
        const { data: need, error: fetchErr } = await supabase
            .from("needs")
            .select("id, owner_id")
            .eq("id", id)
            .single();

        if (fetchErr || !need)
            return NextResponse.json({ error: "Need not found" }, { status: 404 });
        if (need.owner_id !== user.id)
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });

        const { error } = await supabase
            .from("needs")
            .update({ status: "deleted" })
            .eq("id", id);

        if (error) throw error;
        return NextResponse.json({ success: true });
    } catch (err) {
        return handleApiError(err, { fallback: null, label: "needs/[id] DELETE" });
    }
}
