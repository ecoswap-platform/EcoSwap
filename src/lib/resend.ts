/**
 * EcoSwap — Resend email helper (server-side only)
 * Docs: https://resend.com/docs
 * All email templates are self-contained HTML — no external template IDs needed.
 * One env var: RESEND_API_KEY
 */

const RESEND_API = "https://api.resend.com/emails";
const FROM       = process.env.RESEND_FROM_EMAIL ?? "EcoSwap <noreply@ecoswap.in>";
const SUPPORT    = process.env.RESEND_SUPPORT_EMAIL ?? "Support.ecoswap@gmail.com";
const SITE       = process.env.NEXT_PUBLIC_SITE_URL ?? "https://localhost:3000";

// ── Shared HTML wrappers ──────────────────────────────────────────────────────
const wrap = (header: string, body: string, footer = "") => `
<!DOCTYPE html><html><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
</head>
<body style="margin:0;padding:0;background:#f4f4f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f0;padding:40px 16px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
<tr><td style="background:linear-gradient(135deg,#052e1a 0%,#166534 60%,#22c55e 100%);border-radius:16px 16px 0 0;padding:36px 40px;text-align:center;">
${header}
</td></tr>
<tr><td style="background:#ffffff;padding:40px;">${body}</td></tr>
<tr><td style="background:#f8fafc;border-radius:0 0 16px 16px;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
${footer || `<p style="margin:0;font-size:12px;color:#94a3b8;">EcoSwap · <a href="${SITE}" style="color:#16a34a;text-decoration:none;">ecoswap.in</a> · Pune, Maharashtra, India</p>`}
</td></tr>
</table>
</td></tr></table></body></html>`;

const btn = (url: string, text: string, color = "#16a34a") =>
  `<div style="text-align:center;margin-top:28px;">
    <a href="${url}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,${color},${color}dd);color:#fff;text-decoration:none;border-radius:12px;font-size:15px;font-weight:800;box-shadow:0 4px 16px ${color}44;">${text}</a>
  </div>`;

// ── Core send function ────────────────────────────────────────────────────────
async function send(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.warn("[Resend] RESEND_API_KEY not set — skipping email."); return false; }
  try {
    const res = await fetch(RESEND_API, {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to, subject, html, reply_to: replyTo }),
    });
    if (!res.ok) { const t = await res.text(); console.warn("[Resend] Failed:", res.status, t); return false; }
    return true;
  } catch (e) { console.warn("[Resend] Network error:", e); return false; }
}

// ── 1. CONTACT (you receive from visitor) ─────────────────────────────────────
export async function sendContactEmail(p: {
  fromName: string; fromEmail: string; subject: string; message: string;
}) {
  const header = `<span style="font-size:24px;font-weight:900;color:#fff;">📬 EcoSwap</span>
    <p style="margin:6px 0 0;color:rgba(255,255,255,0.75);font-size:13px;">Contact Form Submission</p>`;
  const body = `
    <h2 style="margin:0 0 6px;font-size:20px;font-weight:800;color:#0f172a;">New message from ${p.fromName}</h2>
    <p style="margin:0 0 24px;color:#64748b;font-size:14px;">Via the EcoSwap contact form</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;">
      <tr><td style="padding:20px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="width:70px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;padding:5px 0;">Name</td>
              <td style="font-size:14px;font-weight:600;color:#0f172a;padding:5px 0;">${p.fromName}</td></tr>
          <tr><td style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;padding:5px 0;">Email</td>
              <td style="font-size:14px;font-weight:600;color:#16a34a;padding:5px 0;">${p.fromEmail}</td></tr>
          <tr><td style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;padding:5px 0;">Subject</td>
              <td style="font-size:14px;font-weight:600;color:#0f172a;padding:5px 0;">${p.subject}</td></tr>
        </table>
      </td></tr>
    </table>
    <p style="margin:0 0 8px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Message</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-left:4px solid #16a34a;border-radius:8px;padding:16px 18px;font-size:14px;color:#1e293b;line-height:1.7;white-space:pre-wrap;">${p.message}</div>
    ${btn(`mailto:${p.fromEmail}`, `Reply to ${p.fromName} →`)}`;
  return send(SUPPORT, `New Contact: ${p.subject}`, wrap(header, body), p.fromEmail);
}

// ── 2. CONTACT AUTO-REPLY (visitor gets instant confirmation) ─────────────────
export async function sendContactAutoReply(p: {
  toEmail: string; fromName: string; subject: string; message: string;
}) {
  const header = `<div style="font-size:36px;margin-bottom:12px;">✅</div>
    <h1 style="margin:0;font-size:22px;font-weight:900;color:#fff;">Message Received!</h1>`;
  const body = `
    <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 14px;">Hi ${p.fromName},</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 20px;">Thank you for reaching out! We've received your message about <strong>"${p.subject}"</strong> and will get back to you within <strong>24 hours</strong> on weekdays.</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px;margin-bottom:24px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;">Your message</p>
      <p style="margin:0;font-size:13px;color:#166534;line-height:1.6;font-style:italic;">"${p.message.slice(0, 200)}${p.message.length > 200 ? "…" : ""}"</p>
    </div>
    <p style="font-size:13px;color:#64748b;margin:0;line-height:1.6;">For urgent issues email us at <a href="mailto:${SUPPORT}" style="color:#16a34a;font-weight:700;">${SUPPORT}</a></p>
    <p style="font-size:14px;font-weight:700;color:#0f172a;margin:20px 0 0;">— The EcoSwap Team 🌿</p>`;
  return send(p.toEmail, `We received your message, ${p.fromName}! ✅`, wrap(header, body), SUPPORT);
}

// ── 3. WELCOME ────────────────────────────────────────────────────────────────
export async function sendWelcomeEmail(p: {
  toEmail: string; toName: string; username: string;
}) {
  const header = `<div style="width:60px;height:60px;background:rgba(255,255,255,0.15);border-radius:20px;margin:0 auto 16px;line-height:60px;font-size:30px;text-align:center;">🌿</div>
    <h1 style="margin:0 0 6px;font-size:26px;font-weight:900;color:#fff;">Welcome to EcoSwap!</h1>
    <p style="margin:0;color:rgba(255,255,255,0.8);font-size:14px;">Your sustainable swapping journey starts now</p>`;
  const body = `
    <p style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 14px;">Hi ${p.toName} 👋</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">You're officially part of EcoSwap! Your account <strong style="color:#16a34a;">@${p.username}</strong> is ready. Start listing items and connecting with local swappers.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:22px;margin-bottom:24px;">
      <tr><td><p style="margin:0 0 14px;font-size:12px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;">Get started in 3 steps</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          ${["List items you no longer need", "Browse items from your community", "Send a swap request &amp; chat in-app"].map((s, i) =>
            `<tr><td style="padding:7px 0;"><table cellpadding="0" cellspacing="0"><tr>
              <td style="width:30px;height:30px;background:#16a34a;border-radius:50%;text-align:center;line-height:30px;font-size:13px;font-weight:900;color:#fff;vertical-align:middle;">${i+1}</td>
              <td style="padding-left:12px;font-size:13px;color:#1e293b;vertical-align:middle;">${s}</td>
            </tr></table></td></tr>`).join("")}
        </table>
      </td></tr>
    </table>
    ${btn(`${SITE}/items`, "Start Swapping →")}
    <p style="margin:20px 0 0;font-size:13px;color:#94a3b8;text-align:center;">Every swap saves CO₂. Together we're making a difference. 🌍</p>`;
  return send(p.toEmail, `Welcome to EcoSwap, ${p.toName}! 🌿`, wrap(header, body), SUPPORT);
}

// ── 4. SWAP REQUEST ───────────────────────────────────────────────────────────
export async function sendSwapRequestEmail(p: {
  toEmail: string; senderName: string; offeredItem: string; wantedItem: string;
  swapMessage: string; swapUrl: string;
}) {
  const header = `<div style="font-size:40px;margin-bottom:12px;">🔄</div>
    <h1 style="margin:0 0 6px;font-size:24px;font-weight:900;color:#fff;">New Swap Request!</h1>
    <p style="margin:0;color:rgba(255,255,255,0.75);font-size:13px;">Someone wants to trade with you on EcoSwap</p>`;
  const body = `
    <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 6px;">Hi there! 👋</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;"><strong style="color:#0f172a;">${p.senderName}</strong> has sent you a swap request.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:22px;">
      <tr>
        <td style="width:45%;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:16px;text-align:center;vertical-align:top;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;color:#16a34a;text-transform:uppercase;letter-spacing:.5px;">They're offering</p>
          <div style="font-size:22px;margin:8px 0;">📦</div>
          <p style="margin:0;font-size:13px;font-weight:800;color:#0f172a;line-height:1.4;">${p.offeredItem}</p>
        </td>
        <td style="width:10%;text-align:center;vertical-align:middle;font-size:22px;color:#16a34a;padding:0 6px;">⇄</td>
        <td style="width:45%;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px;text-align:center;vertical-align:top;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;color:#2563eb;text-transform:uppercase;letter-spacing:.5px;">They want your</p>
          <div style="font-size:22px;margin:8px 0;">🎯</div>
          <p style="margin:0;font-size:13px;font-weight:800;color:#0f172a;line-height:1.4;">${p.wantedItem}</p>
        </td>
      </tr>
    </table>
    <p style="margin:0 0 8px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Their message</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #16a34a;border-radius:8px;padding:14px 16px;font-size:14px;color:#334155;line-height:1.7;margin-bottom:8px;font-style:italic;">"${p.swapMessage}"</div>
    ${btn(p.swapUrl, "View & Respond to Swap →")}`;
  return send(p.toEmail, `${p.senderName} wants to swap with you! 🔄`, wrap(header, body), SUPPORT);
}

// ── 5. SWAP ACCEPTED ──────────────────────────────────────────────────────────
export async function sendSwapAcceptedEmail(p: {
  toEmail: string; requesterName: string; offeredItem: string; wantedItem: string; swapUrl: string;
}) {
  const header = `<div style="font-size:48px;margin-bottom:12px;">🎉</div>
    <h1 style="margin:0 0 6px;font-size:24px;font-weight:900;color:#fff;">Swap Accepted!</h1>
    <p style="margin:0;color:rgba(255,255,255,0.8);font-size:14px;">Time to arrange your eco-friendly exchange</p>`;
  const body = `
    <p style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 10px;">Great news, ${p.requesterName}! 🌱</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">Your swap offer has been <strong style="color:#16a34a;">accepted</strong>. Connect with the other swapper and arrange the handover.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:2px solid #86efac;border-radius:14px;margin-bottom:24px;">
      <tr><td style="padding:22px;">
        <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;">✅ Confirmed Swap</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="font-size:12px;color:#64748b;padding:4px 0;width:90px;">Your item</td><td style="font-size:14px;font-weight:700;color:#0f172a;padding:4px 0;">${p.offeredItem}</td></tr>
          <tr><td style="font-size:12px;color:#64748b;padding:4px 0;">You receive</td><td style="font-size:14px;font-weight:700;color:#0f172a;padding:4px 0;">${p.wantedItem}</td></tr>
        </table>
      </td></tr>
    </table>
    <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#0f172a;">📋 Next steps:</p>
    <p style="margin:4px 0;font-size:13px;color:#475569;">💬&nbsp; Use the in-app chat to coordinate the meetup</p>
    <p style="margin:4px 0;font-size:13px;color:#475569;">📍&nbsp; Agree on a safe, public place to exchange</p>
    <p style="margin:4px 0;font-size:13px;color:#475569;">⭐&nbsp; Leave a review after the swap is complete</p>
    ${btn(p.swapUrl, "Open Chat & Arrange Swap →")}`;
  return send(p.toEmail, `🎉 Your swap was accepted!`, wrap(header, body), SUPPORT);
}

// ── 6. SWAP DECLINED ──────────────────────────────────────────────────────────
export async function sendSwapDeclinedEmail(p: {
  toEmail: string; requesterName: string; offeredItem: string; wantedItem: string; swapUrl: string;
}) {
  const header = `<div style="width:60px;height:60px;background:rgba(255,255,255,0.1);border-radius:50%;margin:0 auto 16px;line-height:60px;font-size:28px;text-align:center;">😔</div>
    <h1 style="margin:0;font-size:22px;font-weight:900;color:#fff;">Swap Not Accepted</h1>`;
  const body = `
    <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 10px;">Hi ${p.requesterName},</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 22px;">Your swap request for <strong>${p.wantedItem}</strong> was not accepted this time. Don't give up — there are always more swaps waiting!</p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:18px;margin-bottom:24px;">
      <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#15803d;">💡 What you can do next:</p>
      <p style="margin:4px 0;font-size:13px;color:#166534;">🔍&nbsp; Browse more items in your area</p>
      <p style="margin:4px 0;font-size:13px;color:#166534;">📦&nbsp; List more items to attract better matches</p>
      <p style="margin:4px 0;font-size:13px;color:#166534;">💬&nbsp; Message the owner directly to understand what they want</p>
    </div>
    ${btn(p.swapUrl, "Browse More Items →")}`;
  return send(p.toEmail, `Update on your swap request`, wrap(header, body), SUPPORT);
}

// ── 7. NEW MESSAGE (chat notification) ───────────────────────────────────────
export async function sendNewMessageEmail(p: {
  toEmail: string; toName: string; senderName: string; preview: string; chatUrl: string;
}) {
  const headerColor = "linear-gradient(135deg,#1e1b4b,#3730a3,#4f46e5)";
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f4f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f0;padding:40px 16px;"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
  <tr><td style="background:${headerColor};border-radius:16px 16px 0 0;padding:36px;text-align:center;">
    <div style="font-size:40px;margin-bottom:10px;">💬</div>
    <h1 style="margin:0 0 6px;font-size:22px;font-weight:900;color:#fff;">New Message</h1>
    <p style="margin:0;color:rgba(255,255,255,0.7);font-size:13px;">via EcoSwap In-App Chat</p>
  </td></tr>
  <tr><td style="background:#fff;padding:40px;">
    <p style="font-size:15px;color:#475569;margin:0 0 22px;">Hi <strong style="color:#0f172a;">${p.toName}</strong>, you have a new message from <strong style="color:#4f46e5;">${p.senderName}</strong>.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;"><tr>
      <td style="width:38px;height:38px;background:linear-gradient(135deg,#4f46e5,#3730a3);border-radius:50%;text-align:center;line-height:38px;font-size:14px;font-weight:900;color:#fff;vertical-align:top;">${p.senderName[0]}</td>
      <td style="padding-left:14px;vertical-align:top;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#4f46e5;">${p.senderName}</p>
        <div style="background:#f1f0fe;border:1px solid #c7d2fe;border-radius:0 14px 14px 14px;padding:14px 18px;font-size:14px;color:#1e1b4b;line-height:1.7;">${p.preview}</div>
      </td>
    </tr></table>
    <div style="text-align:center;">
      <a href="${p.chatUrl}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#4f46e5,#3730a3);color:#fff;text-decoration:none;border-radius:12px;font-size:15px;font-weight:800;box-shadow:0 4px 16px rgba(79,70,229,0.3);">Open Chat & Reply →</a>
    </div>
    <p style="margin:16px 0 0;text-align:center;font-size:12px;color:#94a3b8;">Reply directly in EcoSwap — your personal info stays private.</p>
  </td></tr>
  <tr><td style="background:#f8fafc;border-radius:0 0 16px 16px;padding:20px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="margin:0;font-size:12px;color:#94a3b8;">EcoSwap · <a href="${SITE}" style="color:#4f46e5;text-decoration:none;">ecoswap.in</a></p>
  </td></tr>
</table></td></tr></table></body></html>`;
  return send(p.toEmail, `💬 ${p.senderName} sent you a message on EcoSwap`, html, SUPPORT);
}

// ── 8. PASSWORD CHANGED ───────────────────────────────────────────────────────
export async function sendPasswordChangedEmail(p: { toEmail: string; toName: string }) {
  const header = `<div style="width:60px;height:60px;background:rgba(255,255,255,0.15);border-radius:50%;margin:0 auto 16px;line-height:60px;font-size:28px;text-align:center;">🔐</div>
    <h1 style="margin:0 0 6px;font-size:22px;font-weight:900;color:#fff;">Password Changed</h1>
    <p style="margin:0;color:rgba(255,255,255,0.7);font-size:13px;">Your EcoSwap account security update</p>`;
  const body = `
    <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 10px;">Hi ${p.toName},</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 22px;">Your EcoSwap account password was successfully changed. If you made this change, you're all set!</p>
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-left:4px solid #f97316;border-radius:8px;padding:16px 18px;margin-bottom:22px;">
      <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#c2410c;">⚠️ Didn't make this change?</p>
      <p style="margin:0;font-size:13px;color:#9a3412;line-height:1.6;">Contact us immediately at <a href="mailto:${SUPPORT}" style="color:#c2410c;font-weight:700;">${SUPPORT}</a></p>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin-bottom:24px;">
      <tr><td style="font-size:12px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;padding-bottom:10px;">Security details</td></tr>
      <tr><td style="font-size:13px;color:#475569;padding:3px 0;">✅ &nbsp;Password updated successfully</td></tr>
      <tr><td style="font-size:13px;color:#475569;padding:3px 0;">✅ &nbsp;All other sessions invalidated</td></tr>
      <tr><td style="font-size:13px;color:#475569;padding:3px 0;">✅ &nbsp;Your account data remains secure</td></tr>
    </table>
    ${btn(`${SITE}/login`, "Sign In to EcoSwap →")}`;
  return send(p.toEmail, `Your EcoSwap password was changed 🔐`, wrap(header, body), SUPPORT);
}

// ══════════════════════════════════════════════════════════════════════════════
// CHARITY EMAILS
// ══════════════════════════════════════════════════════════════════════════════

// ── 9. CHARITY REGISTRATION SUBMITTED ────────────────────────────────────────
export async function sendCharityRegistrationEmail(p: {
  toEmail: string; charityName: string; submittedAt: string;
}) {
  const header = `
    <div style="width:64px;height:64px;background:rgba(255,255,255,0.15);border-radius:20px;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:32px;line-height:64px;text-align:center;">🏢</div>
    <h1 style="margin:0 0 6px;font-size:24px;font-weight:900;color:#fff;">Application Received!</h1>
    <p style="margin:0;color:rgba(255,255,255,0.75);font-size:14px;">Your charity registration is under review</p>`;

  const body = `
    <p style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 10px;">Hi there,</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
      Thank you for registering <strong style="color:#0f172a;">${p.charityName}</strong> on EcoSwap.
      Your application has been submitted successfully and is now being reviewed by our team.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px;margin-bottom:24px;">
      <tr><td style="padding:22px;">
        <p style="margin:0 0 14px;font-size:11px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;">What happens next</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          ${[
            ["📋", "Our team reviews your organisation details"],
            ["⏱️", "Review typically takes 24–48 business hours"],
            ["📧", "You'll receive an email with the outcome"],
            ["🚀", "If approved, log in and start posting campaigns!"],
          ].map(([icon, text]) => `
            <tr><td style="padding:7px 0;">
              <table cellpadding="0" cellspacing="0"><tr>
                <td style="width:28px;font-size:18px;vertical-align:middle;">${icon}</td>
                <td style="padding-left:10px;font-size:13px;color:#166534;line-height:1.5;vertical-align:middle;">${text}</td>
              </tr></table>
            </td></tr>`).join("")}
        </table>
      </td></tr>
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;">
      <tr><td style="padding:18px 20px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;">Submission details</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-size:12px;color:#64748b;padding:3px 0;width:120px;">Organisation</td>
            <td style="font-size:13px;font-weight:700;color:#0f172a;padding:3px 0;">${p.charityName}</td>
          </tr>
          <tr>
            <td style="font-size:12px;color:#64748b;padding:3px 0;">Email</td>
            <td style="font-size:13px;font-weight:700;color:#16a34a;padding:3px 0;">${p.toEmail}</td>
          </tr>
          <tr>
            <td style="font-size:12px;color:#64748b;padding:3px 0;">Submitted</td>
            <td style="font-size:13px;font-weight:600;color:#0f172a;padding:3px 0;">${p.submittedAt}</td>
          </tr>
          <tr>
            <td style="font-size:12px;color:#64748b;padding:3px 0;">Status</td>
            <td style="padding:3px 0;">
              <span style="display:inline-block;padding:2px 10px;border-radius:100px;background:#fffbeb;border:1px solid #fde68a;font-size:11px;font-weight:800;color:#b45309;">⏳ Pending Review</span>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>

    <p style="font-size:13px;color:#64748b;margin:0 0 4px;">Questions? Contact us at <a href="mailto:${SUPPORT}" style="color:#16a34a;font-weight:700;">${SUPPORT}</a></p>
    <p style="font-size:14px;font-weight:700;color:#0f172a;margin:16px 0 0;">— The EcoSwap Team 🌿</p>`;

  return send(p.toEmail, `EcoSwap Charity Application Received — ${p.charityName}`, wrap(header, body), SUPPORT);
}

// ── 10. CHARITY APPROVED ──────────────────────────────────────────────────────
export async function sendCharityApprovalEmail(p: {
  toEmail: string; charityName: string; dashboardUrl: string; profileUrl: string;
}) {
  const header = `
    <div style="font-size:52px;margin-bottom:12px;">🎉</div>
    <h1 style="margin:0 0 6px;font-size:26px;font-weight:900;color:#fff;">You're Approved!</h1>
    <p style="margin:0;color:rgba(255,255,255,0.8);font-size:14px;">Your charity account is now active on EcoSwap</p>`;

  const body = `
    <p style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 12px;">Congratulations! 🌿</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 24px;">
      We're excited to welcome <strong style="color:#0f172a;">${p.charityName}</strong> to the EcoSwap community!
      Your charity account has been <strong style="color:#16a34a;">approved and activated</strong>.
      You can now log in and start creating donation campaigns.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:2px solid #86efac;border-radius:16px;margin-bottom:26px;">
      <tr><td style="padding:24px;">
        <p style="margin:0 0 16px;font-size:11px;font-weight:700;color:#15803d;text-transform:uppercase;letter-spacing:.5px;">✅ What you can do now</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          ${[
            ["📢", "Post donation campaigns to reach thousands of users"],
            ["💬", "Receive messages from donors directly in-app"],
            ["🏷️", "Manage campaign urgency, status and item needs"],
            ["👤", "Your public profile shows all your active campaigns"],
            ["🔔", "Get notified when users want to donate"],
          ].map(([icon, text]) => `
            <tr><td style="padding:6px 0;">
              <table cellpadding="0" cellspacing="0"><tr>
                <td style="width:26px;font-size:17px;vertical-align:middle;">${icon}</td>
                <td style="padding-left:10px;font-size:13px;color:#166534;line-height:1.5;vertical-align:middle;font-weight:600;">${text}</td>
              </tr></table>
            </td></tr>`).join("")}
        </table>
      </td></tr>
    </table>

    ${btn(p.dashboardUrl, "Go to My Dashboard →")}

    <p style="margin:20px 0 8px;font-size:13px;color:#64748b;text-align:center;">
      Or view your <a href="${p.profileUrl}" style="color:#16a34a;font-weight:700;text-decoration:none;">public charity profile →</a>
    </p>

    <div style="margin-top:28px;padding:16px 20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#64748b;">📋 Quick start tips</p>
      <p style="margin:3px 0;font-size:12px;color:#94a3b8;">• Set your campaign urgency to <strong>High</strong> for urgent needs — it gets featured first</p>
      <p style="margin:3px 0;font-size:12px;color:#94a3b8;">• Add clear images to increase donor trust</p>
      <p style="margin:3px 0;font-size:12px;color:#94a3b8;">• Be specific about item needs (size, quantity, condition)</p>
    </div>

    <p style="font-size:14px;font-weight:700;color:#0f172a;margin:24px 0 0;">Welcome aboard! — The EcoSwap Team 🌿</p>`;

  return send(
    p.toEmail,
    `🎉 Congratulations! ${p.charityName} is approved on EcoSwap`,
    wrap(header, body),
    SUPPORT
  );
}

// ── 11. CHARITY DECLINED ──────────────────────────────────────────────────────
export async function sendCharityDeclinedEmail(p: {
  toEmail: string; charityName: string; reason?: string;
}) {
  const header = `
    <div style="width:64px;height:64px;background:rgba(255,255,255,0.1);border-radius:50%;margin:0 auto 16px;line-height:64px;font-size:28px;text-align:center;">😔</div>
    <h1 style="margin:0;font-size:22px;font-weight:900;color:#fff;">Application Update</h1>
    <p style="margin:6px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">Regarding your EcoSwap charity registration</p>`;

  const body = `
    <p style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 12px;">Hi there,</p>
    <p style="font-size:14px;color:#475569;line-height:1.7;margin:0 0 22px;">
      Thank you for your interest in joining EcoSwap as a charity organisation.
      After reviewing your application for <strong style="color:#0f172a;">${p.charityName}</strong>,
      we are unable to approve your account at this time.
    </p>

    ${p.reason ? `
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-left:4px solid #f97316;border-radius:10px;padding:16px 18px;margin-bottom:22px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#c2410c;text-transform:uppercase;letter-spacing:.5px;">Reason provided</p>
      <p style="margin:0;font-size:13px;color:#9a3412;line-height:1.6;">${p.reason}</p>
    </div>` : ""}

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin-bottom:24px;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#0f172a;">What you can do:</p>
      <p style="margin:4px 0;font-size:13px;color:#475569;">📧 &nbsp;Contact our team to understand the decision</p>
      <p style="margin:4px 0;font-size:13px;color:#475569;">📝 &nbsp;Reapply after addressing any concerns raised</p>
      <p style="margin:4px 0;font-size:13px;color:#475569;">💬 &nbsp;We're happy to guide you through the requirements</p>
    </div>

    ${btn(`mailto:${SUPPORT}`, "Contact Our Team →", "#475569")}

    <p style="margin:24px 0 0;font-size:13px;color:#64748b;line-height:1.7;">
      We appreciate your commitment to making a positive impact. If you believe this decision was made in error,
      please don't hesitate to reach out to us at
      <a href="mailto:${SUPPORT}" style="color:#16a34a;font-weight:700;">${SUPPORT}</a>.
    </p>

    <p style="font-size:14px;font-weight:700;color:#0f172a;margin:18px 0 0;">— The EcoSwap Team 🌿</p>`;

  return send(
    p.toEmail,
    `Update on your EcoSwap charity application`,
    wrap(header, body),
    SUPPORT
  );
}
