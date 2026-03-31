import { NextRequest, NextResponse } from "next/server";
import { sendPasswordChangedEmail } from "@/lib/resend";

export async function POST(req: NextRequest) {
  try {
    const { email, name } = await req.json();
    if (email) await sendPasswordChangedEmail({ toEmail: email, toName: name ?? "there" });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false });
  }
}
