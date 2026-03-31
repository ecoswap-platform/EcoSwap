/**
 * EcoSwap — Server-side EmailJS helper
 * Uses the EmailJS REST API so it works in API routes (Node.js, no browser required).
 * All env vars must be set in .env.local
 */

const EJS_URL     = "https://api.emailjs.com/api/v1.0/email/send";
const SERVICE_ID  = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID  ?? "";
const PUBLIC_KEY  = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY  ?? "";

// // ── Template IDs — add yours after creating them on emailjs.com ──────────────
// export const TEMPLATES = {
//   CONTACT:       process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_CONTACT       ?? "",
//   WELCOME:       process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_WELCOME       ?? "",
//   SWAP_REQUEST:  process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_SWAP_REQUEST  ?? "",
//   SWAP_ACCEPTED: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_SWAP_ACCEPTED ?? "",
//   SWAP_DECLINED: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_SWAP_DECLINED ?? "",
//   NEW_MESSAGE:        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_NEW_MESSAGE        ?? "",
//   PASSWORD_RESET:     process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_PASSWORD_RESET     ?? "",
//   PASSWORD_CHANGED:   process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_PASSWORD_CHANGED   ?? "",
// };

interface SendParams {
  templateId: string;
  variables:  Record<string, string>;
}

/**
 * Send an email via EmailJS REST API.
 * Returns true on success, false on failure (never throws — always non-fatal).
 */
export async function sendEmail({ templateId, variables }: SendParams): Promise<boolean> {
  if (!SERVICE_ID || !PUBLIC_KEY || !templateId) {
    console.warn("[EmailJS] Missing env vars — skipping email send.");
    return false;
  }
  try {
    const res = await fetch(EJS_URL, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id:  SERVICE_ID,
        template_id: templateId,
        user_id:     PUBLIC_KEY,
        template_params: variables,
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      console.warn("[EmailJS] Send failed:", res.status, txt);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[EmailJS] Network error:", err);
    return false;
  }
}
