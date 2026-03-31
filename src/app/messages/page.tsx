"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import AvatarImage from "@/components/AvatarImage";

const _supabase = createClient();
import Navbar from "@/components/navbar/Navbar";
import Link from "next/link";

function timeAgo(d: string) {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function MessagesPage() {
  const router = useRouter();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser, authState } = useUserContext();

  const [myId, setMyId]   = useState<string | null>(null);
  const [convs, setConvs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const hasInitRef = useRef(false);

  useEffect(() => {
    // Wait while context is resolving
    if (authState === "checking") return;
    // Confirmed logged out → redirect. authState="in" guarantees ctxUser is set.
    if (authState === "out") { router.replace("/login?redirectTo=/messages"); return; }
    // Prevent double-invoke
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    let cancelled = false;
    const init = async () => {
      try {
        // User ID comes from context — no network call, no lock, instantly available
        const userId = ctxUser.id;
        if (!cancelled) setMyId(userId);

        const { data, error } = await _supabase
          .from("conversations")
          .select(`
            id, updated_at,
            participant_a:users!conversations_participant_a_id_fkey(id, full_name, username, avatar_url),
            participant_b:users!conversations_participant_b_id_fkey(id, full_name, username, avatar_url)
          `)
          .or(`participant_a_id.eq.${userId},participant_b_id.eq.${userId}`)
          .order("updated_at", { ascending: false });

        if (cancelled) return;

        if (error) {
          console.warn("Conversations query:", error.message);
          setConvs([]);
        } else {
          const withLastMsg = await Promise.all(
            (data ?? []).map(async (conv: any) => {
              const { data: msgs } = await _supabase
                .from("messages")
                .select("content, created_at, sender_id")
                .eq("conversation_id", conv.id)
                .order("created_at", { ascending: false })
                .limit(1);
              return { ...conv, lastMessage: msgs?.[0] ?? null };
            })
          );
          if (!cancelled) setConvs(withLastMsg);
        }
      } catch (err) {
        console.error("Messages load:", err);
        if (!cancelled) setConvs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    init();
    return () => { cancelled = true; };
  }, [authState, ctxUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const getOther = (conv: any) =>
    myId === conv.participant_a?.id ? conv.participant_b : conv.participant_a;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar />
      <div style={{ maxWidth: "680px", margin: "0 auto", padding: "32px 16px" }}>

        {/* Header */}
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "22px", fontWeight: 900, color: "var(--text)", margin: 0 }}>Messages</h1>
          <p style={{ fontSize: "12px", color: "var(--muted)", margin: "4px 0 0" }}>
            {loading ? "Loading…" : `${convs.length} conversation${convs.length !== 1 ? "s" : ""}`}
          </p>
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: "72px", borderRadius: "16px", background: "var(--card)", border: "1px solid var(--border)", animation: "pulse 1.5s ease infinite" }} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && convs.length === 0 && (
          <div style={{ textAlign: "center", padding: "72px 24px" }}>
            <div style={{ width: "72px", height: "72px", borderRadius: "50%", background: "var(--hover)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
            </div>
            <p style={{ fontSize: "17px", fontWeight: 800, color: "var(--text)", margin: "0 0 8px" }}>No conversations yet</p>
            <p style={{ fontSize: "13px", color: "var(--muted)", marginBottom: "24px", lineHeight: 1.6 }}>
              Start a chat by tapping <strong>&quot;Send a Message&quot;</strong> on any<br/>item listing or donation campaign.
            </p>
            <Link href="/items" style={{ display: "inline-block", padding: "11px 28px", borderRadius: "100px", background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: "13px", fontWeight: 700, textDecoration: "none" }}>
              Browse Items →
            </Link>
          </div>
        )}

        {/* Conversation list */}
        {!loading && convs.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {convs.map(conv => {
              const other = getOther(conv);
              const last  = conv.lastMessage;
              const name  = other?.full_name || other?.username || "User";
              const initials = name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
              return (
                <Link key={conv.id} href={`/messages/${conv.id}`}
                  style={{ display: "flex", alignItems: "center", gap: "14px", padding: "16px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "16px", textDecoration: "none", transition: "border-color .15s, box-shadow .15s" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "#16a34a"; (e.currentTarget as HTMLAnchorElement).style.boxShadow = "0 2px 12px rgba(22,163,74,.12)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLAnchorElement).style.boxShadow = "none"; }}>
                  {/* Avatar */}
                  <AvatarImage src={other?.avatar_url} name={name} size={50} style={{ flexShrink: 0 }} />
                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "3px" }}>
                      <span style={{ fontSize: "14px", fontWeight: 800, color: "var(--text)" }}>{name}</span>
                      {last && <span style={{ fontSize: "11px", color: "var(--muted)", flexShrink: 0, marginLeft: "8px" }}>{timeAgo(last.created_at)}</span>}
                    </div>
                    <p style={{ fontSize: "12px", color: "var(--muted)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {last
                        ? (last.sender_id === myId ? "You: " : "") + last.content
                        : "Tap to start the conversation"}
                    </p>
                  </div>
                  {/* Arrow */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </Link>
              );
            })}
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{ __html: `@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}` }} />
    </div>
  );
}
