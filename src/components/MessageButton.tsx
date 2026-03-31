"use client";
// Reusable "Send a Message" button.
// Opens/creates a conversation with the target user.
// Redirects to /login if not signed in.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";

const _supabase = createClient();

interface Props {
  targetUserId: string;
  targetName?: string;
  variant?: "primary" | "secondary" | "outline";
  fullWidth?: boolean;
  label?: string;
}

export default function MessageButton({
  targetUserId, targetName, variant = "secondary", fullWidth = false, label,
}: Props) {
  const router = useRouter();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser } = useUserContext();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);

    try {
      // User ID comes from context — no network call, no lock, instantly available
      const userId = ctxUser?.id;
      if (!userId) {
        router.push("/login?redirectTo=/messages");
        return;
      }
      if (userId === targetUserId) {
        setLoading(false);
        return; // can't message yourself
      }

      // Find or create conversation — canonical ordering: smaller UUID is participant_a
      const [a, b] = [userId, targetUserId].sort();

      let { data: conv } = await _supabase
        .from("conversations")
        .select("id")
        .eq("participant_a_id", a)
        .eq("participant_b_id", b)
        .single();

      if (!conv) {
        const { data: newConv, error } = await _supabase
          .from("conversations")
          .insert({ participant_a_id: a, participant_b_id: b })
          .select("id")
          .single();
        if (error || !newConv) {
          console.error("Could not create conversation:", error?.message);
          setLoading(false);
          return;
        }
        conv = newConv;
      }

      router.push(`/messages/${conv.id}`);
    } catch (err) {
      console.error("MessageButton:", err);
      setLoading(false);
    }
    // Note: don't setLoading(false) on success — we're navigating away
  };

  const displayText = label ?? (targetName ? `Message ${targetName.split(" ")[0]}` : "Send a Message");

  const base: React.CSSProperties = {
    display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
    width: fullWidth ? "100%" : "auto",
    fontFamily: "inherit", cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.7 : 1, border: "none",
    transition: "opacity .15s",
  };

  const variants: Record<string, React.CSSProperties> = {
    primary:   { ...base, padding: "12px 20px", borderRadius: "14px", background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: "14px", fontWeight: 800, boxShadow: "0 4px 14px rgba(22,163,74,.3)" },
    secondary: { ...base, padding: "12px 20px", borderRadius: "14px", background: "var(--hover,#f3f4f6)", color: "var(--text)", fontSize: "14px", fontWeight: 700 },
    outline:   { ...base, padding: "10px 18px", borderRadius: "13px", border: "1.5px solid var(--border)", background: "var(--card)", color: "var(--text)", fontSize: "13px", fontWeight: 700 },
  };

  return (
    <button onClick={handleClick} disabled={loading} style={variants[variant]}
      onMouseEnter={e => { if (!loading && variant === "outline") (e.currentTarget as HTMLButtonElement).style.borderColor = "#16a34a"; }}
      onMouseLeave={e => { if (variant === "outline") (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)"; }}>
      {loading ? (
        <svg style={{ animation: "mb-spin .8s linear infinite", flexShrink: 0 }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10" opacity=".2"/>
          <path d="M12 2a10 10 0 019.8 8" opacity=".9"/>
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
        </svg>
      )}
      {displayText}
      <style dangerouslySetInnerHTML={{ __html: `@keyframes mb-spin{to{transform:rotate(360deg)}}` }} />
    </button>
  );
}
