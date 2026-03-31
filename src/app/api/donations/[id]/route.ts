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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = createRouteClient(request);
    const { data, error } = await supabase.from("donation_campaigns").select("*").eq("id", id).single();
    if (error || !data) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    return NextResponse.json(data, { status: 200 });
  } catch (err) { return handleApiError(err, { fallback: null, label: "donations/[id] GET" }); }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = createRouteClient(request);

    // Auth check
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    // Ownership check using admin client — RLS can block SELECT for charity accounts
    // on donation_campaigns. Admin client bypasses RLS for this read-only check.
    const adminForCheck = getAdminClient();
    const checkClient = adminForCheck ?? supabase;
    const { data: existing } = await checkClient
      .from("donation_campaigns").select("owner_id").eq("id", id).single();
    if (!existing)
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    if (existing.owner_id !== user.id)
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    const body = await request.json();
    const allowed: Record<string, any> = {};
    for (const key of ["title","description","category","urgency","location","image_url","items","status","images","certificates"]) {
      if (body[key] !== undefined) allowed[key] = body[key];
    }
    allowed.updated_at = new Date().toISOString();

    // Use admin client for UPDATE to bypass RLS restrictions on updates
    const admin = getAdminClient() ?? supabase;
    const { data, error } = await admin
      .from("donation_campaigns").update(allowed).eq("id", id).select().single();
    if (error) {
      console.error("[donations/PATCH] Update error:", error.message);
      throw error;
    }
    return NextResponse.json(data, { status: 200 });
  } catch (err) { return handleApiError(err, { fallback: null, label: "donations/[id] PATCH" }); }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = createRouteClient(request);
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    // Use admin client for ownership check + delete to bypass RLS
    const adminDel = getAdminClient() ?? supabase;
    const { data: existing } = await adminDel
      .from("donation_campaigns").select("owner_id").eq("id", id).single();
    if (!existing)
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    if (existing.owner_id !== user.id)
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });

    const { error } = await adminDel.from("donation_campaigns").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ message: "Campaign deleted." }, { status: 200 });
  } catch (err) { return handleApiError(err, { fallback: null, label: "donations/[id] DELETE" }); }
}