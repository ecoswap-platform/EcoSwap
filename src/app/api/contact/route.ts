import { NextRequest, NextResponse } from "next/server";
import { sendContactEmail, sendContactAutoReply } from "@/lib/resend";

export async function POST(req: NextRequest) {
  try {
    const { name, email, subject, message } = await req.json();
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim())
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });

    // Send both in parallel — non-fatal if either fails
    const [notified, replied] = await Promise.all([
      sendContactEmail({ fromName: name, fromEmail: email, subject, message }),
      sendContactAutoReply({ toEmail: email, fromName: name, subject, message }),
    ]);

    if (!notified) console.warn("[Contact] Failed to notify support team");
    if (!replied)  console.warn("[Contact] Failed to send auto-reply");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Contact API]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
