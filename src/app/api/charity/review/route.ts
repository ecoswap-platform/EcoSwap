/**
 * POST /api/charity/review
 *
 * Called by the Admin Panel to approve or decline a charity account.
 * Admin panel updates Supabase directly AND calls this endpoint to send
 * the email notification via Resend (admin panel has no RESEND_API_KEY,
 * only the main EcoSwap app does).
 *
 * No shared secret needed — this endpoint only sends an email.
 * All Supabase mutations are done by the admin panel directly.
 *
 * Body: { type: "approved"|"rejected", charityName, email, reason? }
 *
 * Admin panel integration:
 *   await fetch("https://ecoswap.in/api/charity/review", {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     body: JSON.stringify({ type: "approved", charityName, email }),
 *   });
 */

import { NextRequest, NextResponse }                          from "next/server";
import { sendCharityApprovalEmail, sendCharityDeclinedEmail } from "@/lib/resend";
import { z }                                                  from "zod";

const Schema = z.object({
  type:        z.enum(["approved", "rejected"]),
  charityName: z.string().min(1, "charityName required"),
  email:       z.string().email("Invalid email"),
  reason:      z.string().optional(),
  userId:      z.string().optional(),   // user UUID for building the profile URL
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }); }

  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { type, charityName, email, reason, userId } = parsed.data;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://localhost:3000";

  let emailSent = false;

  if (type === "approved") {
    emailSent = await sendCharityApprovalEmail({
      toEmail:      email,
      charityName,
      dashboardUrl: `${siteUrl}/charity/dashboard`,
      profileUrl:   userId ? `${siteUrl}/charity/${userId}` : `${siteUrl}/donations`,
    }).catch(e => {
      console.warn("[charity/review] approval email failed:", e instanceof Error ? e.message : e);
      return false;
    });
  } else {
    emailSent = await sendCharityDeclinedEmail({
      toEmail:     email,
      charityName,
      reason,
    }).catch(e => {
      console.warn("[charity/review] declined email failed:", e instanceof Error ? e.message : e);
      return false;
    });
  }

  console.log(`[charity/review] ${type} email → ${email} | sent: ${emailSent}`);

  return NextResponse.json({
    success:   true,
    emailSent,
    message:   `${type} email ${emailSent ? "sent" : "failed (check logs)"} to ${email}`,
  });
}
