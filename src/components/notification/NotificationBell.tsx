"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import { useRouter } from "next/navigation";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";

const _supabase = createClient();
const POLL_MS = 15000;

export default function NotificationBell() {
  const router      = useRouter();
  const { enabled } = useNotificationPrefs();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser, authState } = useUserContext();

  const [unread, setUnread] = useState(0);

  const fetchUnread = useCallback(async (uid: string) => {
    const { count } = await _supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", uid)
      .eq("is_read", false);
    setUnread(count ?? 0);
  }, []);

  useEffect(() => {
    // Not logged in or context still loading → nothing to do
    if (authState !== "in" || !ctxUser?.id) { setUnread(0); return; }
    if (!enabled) { setUnread(0); return; }

    const uid = ctxUser.id;
    fetchUnread(uid);

    const channel = _supabase
      .channel(`bell-${uid}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "notifications",
        filter: `user_id=eq.${uid}`,
      }, () => setUnread(prev => prev + 1))
      .subscribe();

    const timer = setInterval(() => fetchUnread(uid), POLL_MS);

    return () => {
      clearInterval(timer);
      _supabase.removeChannel(channel);
    };
  }, [authState, ctxUser?.id, enabled, fetchUnread]);

  return (
    <button
      onClick={() => router.push("/notifications")}
      title={enabled ? "Notifications" : "Notifications (paused)"}
      style={{
        width: "40px", height: "40px", borderRadius: "12px",
        background: "var(--card)", border: "1.5px solid var(--border)",
        cursor: "pointer", display: "flex", alignItems: "center",
        justifyContent: "center", position: "relative", transition: "border-color .15s, opacity .2s",
        opacity: enabled ? 1 : 0.45,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = "var(--brand)")}
      onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
    >
      {enabled ? (
        <svg width="18" height="18" fill="none" stroke="var(--muted)" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ) : (
        <svg width="18" height="18" fill="none" stroke="var(--muted)" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      )}

      {enabled && unread > 0 && (
        <span style={{
          position: "absolute", top: "-5px", right: "-5px",
          minWidth: "18px", height: "18px", borderRadius: "9px",
          background: "#ef4444", color: "white",
          fontSize: "10px", fontWeight: 900,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "0 4px", border: "2px solid var(--bg)",
        }}>
          {unread > 9 ? "9+" : unread}
        </span>
      )}

      {!enabled && (
        <span style={{
          position: "absolute", bottom: "-3px", right: "-3px",
          width: "10px", height: "10px", borderRadius: "50%",
          background: "#f59e0b", border: "2px solid var(--bg)",
        }} />
      )}
    </button>
  );
}
