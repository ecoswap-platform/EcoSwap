import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

/**
 * GET /api/needs
 * Returns the logged-in user's active needs.
 */
export async function GET(request: NextRequest) {
    try {
        const supabase = createRouteClient(request);
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { data, error } = await supabase
            .from("needs")
            .select("*")
            .eq("owner_id", user.id)
            .eq("status", "active")
            .order("created_at", { ascending: false });

        if (error) throw error;
        return NextResponse.json(data ?? []);
    } catch (err) {
        return handleApiError(err, { fallback: [], label: "needs GET" });
    }
}

/**
 * POST /api/needs
 * Creates a new need for the logged-in user.
 * Body: { title, description?, category?, latitude?, longitude?, locationLabel?, radiusKm? }
 */
export async function POST(request: NextRequest) {
    try {
        const supabase = createRouteClient(request);
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user)
            return NextResponse.json({ error: "Unauthorized. Please log in to post a need." }, { status: 401 });

        const body = await request.json();
        if (!body.title?.trim())
            return NextResponse.json({ error: "title is required." }, { status: 400 });

        // Limit: max 5 active needs per user
        const { count } = await supabase
            .from("needs")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", user.id)
            .eq("status", "active");
        if ((count ?? 0) >= 5)
            return NextResponse.json({
                error: "You can only have 5 active needs at a time. Fulfil or delete some first.",
                code: "NEEDS_LIMIT_REACHED",
            }, { status: 429 });

        const { data, error } = await supabase
            .from("needs")
            .insert({
                owner_id: user.id,
                title: body.title.trim(),
                description: body.description ?? "",
                category: body.category ?? "",
                latitude: body.latitude ?? null,
                longitude: body.longitude ?? null,
                location_label: body.locationLabel ?? null,
                radius_km: body.radiusKm ?? 50,
                status: "active",
            })
            .select()
            .single();

        if (error) throw error;
        return NextResponse.json(data, { status: 201 });
    } catch (err) {
        return handleApiError(err, { fallback: null, label: "needs POST" });
    }
}
