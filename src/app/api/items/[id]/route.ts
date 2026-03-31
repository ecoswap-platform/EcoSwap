import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase/route-client";
import { handleApiError } from "@/lib/error-handler";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = createRouteClient(request);
    const { data: item, error } = await supabase.from("items").select("*").eq("id", id).single();
    if (error || !item) return NextResponse.json({ message: "Item not found" }, { status: 404 });
    return NextResponse.json(item);
  } catch (err) { return handleApiError(err, { fallback: null, label: "items/[id] GET" }); }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id }   = await params;
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const allowed = ["status", "title", "description", "urgency", "condition"];
    const update: Record<string, any> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) update[key] = body[key];
    }
    if (Object.keys(update).length === 0)
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });

    // Verify ownership
    const { data: existing } = await supabase.from("items").select("owner_id").eq("id", id).single();
    if (!existing) return NextResponse.json({ error: "Item not found." }, { status: 404 });
    if (existing.owner_id !== user.id) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    const { data, error } = await supabase.from("items").update(update).eq("id", id).select().single();
    if (error) throw error;
    return NextResponse.json(data, { status: 200 });
  } catch (err) { return handleApiError(err, { fallback: null, label: "items/[id] PATCH" }); }
}