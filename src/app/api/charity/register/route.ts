/**
 * POST /api/charity/register
 *
 * Registers a new charity organisation account.
 * Flow:
 *   1. Validate input (Zod)
 *   2. Check email not already registered
 *   3. Create Supabase auth user (email confirmed immediately)
 *   4. Insert row in public.charities (status=PENDING, is_active=false)
 *   5. Insert row in public.users with role="charity"
 *   6. Send confirmation email via Resend
 *   7. Return { success, charityId }
 */

import { NextRequest, NextResponse }   from "next/server";
import { createAdminClient }            from "@/lib/supabase/supabase-admin";
import { sendCharityRegistrationEmail } from "@/lib/resend";
import { z }                            from "zod";

const Schema = z.object({
  charity_name: z.string().min(3,  "Charity name must be at least 3 characters"),
  email:        z.string().email("Invalid email address"),
  password:     z.string().min(8,  "Password must be at least 8 characters"),
  description:  z.string().optional().default(""),
  category:     z.string().optional().default("General"),
  location:     z.string().optional().default(""),
  phone:        z.string().optional().default(""),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }

  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { charity_name, email, password, description, category, location } = parsed.data;
  const admin = createAdminClient();

  // ── 1. Check for existing charity email ────────────────────────────────────
  const { data: existingCharity } = await admin
    .from("charities").select("id, status").eq("email", email).single();

  if (existingCharity) {
    return NextResponse.json(
      { error: "A charity account with this email already exists. Please log in.", status: existingCharity.status },
      { status: 409 }
    );
  }

  // ── 2. Create Supabase auth user ────────────────────────────────────────────
  const { data: authData, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: charity_name, is_charity: true },
  });

  if (authErr || !authData.user) {
    if (authErr?.message?.includes("already") || authErr?.status === 422) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: authErr?.message ?? "Failed to create account" }, { status: 500 });
  }

  const userId = authData.user.id;

  // ── 3. Insert charity row ──────────────────────────────────────────────────
  const { data: charityRow, error: charityErr } = await admin
    .from("charities")
    .insert({
      charity_name,
      email,
      status:    "PENDING",
      is_active: false,
      auto_registration_id: `CHARITY-${Date.now()}`,
    })
    .select("id")
    .single();

  if (charityErr || !charityRow) {
    await admin.auth.admin.deleteUser(userId);
    console.error("[charity/register] charities insert failed:", charityErr?.message);
    return NextResponse.json({ error: "Failed to create charity record. Please try again." }, { status: 500 });
  }

  // ── 4. Upsert users row with role="charity" ──────────────────────────────────
  // IMPORTANT: Use upsert (not insert) because Supabase may have a DB trigger
  // that auto-creates a users row with role="user" when auth.admin.createUser()
  // is called. A plain insert would hit a duplicate key conflict and silently
  // leave the row as role="user". Upsert overwrites the trigger-created row.
  const username = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "") + "_org";
  const { error: userErr } = await admin.from("users").upsert(
    {
      id:          userId,
      full_name:   charity_name,
      username,
      bio:         description,
      location,
      is_verified: false,
      is_active:   false,
      role:        "charity",   // ← overwrites any trigger-created "user" role
    },
    { onConflict: "id" }
  );
  if (userErr) {
    console.warn("[charity/register] users upsert:", userErr.message);
  }

  // ── 5. Send confirmation email ─────────────────────────────────────────────
  const submittedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
  });

  try {
    await sendCharityRegistrationEmail({ toEmail: email, charityName: charity_name, submittedAt });
  } catch (e: unknown) {
    console.warn("[charity/register] email failed:", e instanceof Error ? e.message : e);
  }

  console.log(`[charity/register] ✅ ${charity_name} (${email}) submitted — pending approval`);

  return NextResponse.json({
    success:   true,
    userId,
    charityId: charityRow.id,
    message:   "Registration submitted. Check your email for confirmation.",
  }, { status: 201 });
}
