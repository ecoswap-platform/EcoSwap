"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import AvatarImage from "@/components/AvatarImage";
import dynamic from "next/dynamic";

const _supabase = createClient();
// Dynamic import — prevents SSR issues with map libs
const LocationPickerMap = dynamic(() => import("@/components/maps/LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div style={{ height:"260px", background:"var(--skeleton)", borderRadius:"16px", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ width:"24px", height:"24px", border:"3px solid #16a34a", borderTopColor:"transparent", borderRadius:"50%", animation:"spin .8s linear infinite" }} />
    </div>
  ),
});
import Navbar from "@/components/navbar/Navbar";
import Link from "next/link";

function timeLabel(d: string) {
  const date = new Date(d);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const isYesterday = new Date(now.getTime() - 86400000).toDateString() === date.toDateString();
  const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  if (isToday) return time;
  if (isYesterday) return `Yesterday ${time}`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " · " + time;
}

type Msg = {
  id: string; content: string; sender_id: string; created_at: string; is_read: boolean;
  msg_type?: "text" | "item" | "location";
  item_id?: string; item_title?: string; item_image?: string; item_status?: string;
};
type Item = { id: string; title: string; images: string[]; status: string; category: string };

export default function ConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const router   = useRouter();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser, authState } = useUserContext();

  const [myId,        setMyId]        = useState<string | null>(null);
  const [other,       setOther]       = useState<any>(null);
  const [messages,    setMessages]    = useState<Msg[]>([]);
  const [text,        setText]        = useState("");
  const [sending,     setSending]     = useState(false);
  const [loading,     setLoading]     = useState(true);
  const [myItems,     setMyItems]     = useState<Item[]>([]);
  // Attach panel: "items" tab or "location" tab
  const [showAttach,  setShowAttach]  = useState(false);
  const [attachTab,   setAttachTab]   = useState<"items"|"location">("items");
  const [pickedLoc,   setPickedLoc]   = useState<{lat:number;lng:number;label:string}|null>(null);

  const hasInitRef = useRef(false);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLTextAreaElement>(null);
  const attachRef  = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
  }, []);

  // ── Load conversation ────────────────────────────────────────────────────
  useEffect(() => {
    // Wait while context resolves (reads localStorage — nearly instant, <5 ms)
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

        const { data: conv, error: convErr } = await _supabase
          .from("conversations")
          .select(`id, participant_a:users!conversations_participant_a_id_fkey(id,full_name,username,avatar_url,rating,total_swaps,location,is_verified), participant_b:users!conversations_participant_b_id_fkey(id,full_name,username,avatar_url,rating,total_swaps,location,is_verified)`)
          .eq("id", conversationId).single();

        if (convErr || !conv) { router.replace("/messages"); return; }
        if (cancelled) return;
        const otherUser = conv.participant_a?.id === userId ? conv.participant_b : conv.participant_a;
        setOther(otherUser);

        const { data: msgs } = await _supabase
          .from("messages")
          .select("id, content, sender_id, created_at, is_read, msg_type, item_id, item_title, item_image, item_status")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });

        if (cancelled) return;
        setMessages((msgs ?? []) as Msg[]);

        const { data: items } = await _supabase
          .from("items").select("id, title, images, status, category")
          .eq("owner_id", userId).eq("status", "available").order("created_at", { ascending: false }).limit(20);
        if (!cancelled) setMyItems((items ?? []) as Item[]);

        await _supabase.from("messages").update({ is_read: true })
          .eq("conversation_id", conversationId).neq("sender_id", userId).eq("is_read", false);

        // ── Suppress message notifications while user is in this conversation ─
        // Delete any existing "message" type notifications for this conversation.
        // New ones arriving via realtime will also be auto-deleted (see Realtime effect below).
        await _supabase.from("notifications")
          .delete()
          .eq("user_id", userId)
          .eq("type", "message")
          .filter("data->conversation_id", "eq", conversationId);

      } catch (err) { console.error("Conversation load:", err); }
      finally { if (!cancelled) setLoading(false); }
    };
    init();
    return () => { cancelled = true; };
  }, [authState, ctxUser?.id, conversationId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Shared broadcast channel ref (created once myId is set) ──────────────
  // We keep a ref so send functions can broadcast on the same channel
  const broadcastChannelRef = useRef<any>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // ── Realtime: Broadcast (instant) + postgres_changes (fallback) ──────────
  useEffect(() => {
    if (!myId) return;

    // Create a single channel that handles both broadcast (instant P2P push)
    // and postgres_changes (fallback for missed messages on reconnect).
    // Broadcast is the primary path: sender explicitly sends the message
    // object through the channel right after DB insert — sub-100ms delivery
    // without needing postgres replication enabled on the messages table.
    const ch = _supabase
      .channel(`conv-${conversationId}`, {
        config: { broadcast: { self: false }, presence: { key: myId } },
      })
      // ── Primary: instant broadcast from the other user's send function ──
      .on("broadcast", { event: "new_message" }, ({ payload }: { payload: Msg }) => {
        if (payload.sender_id === myId) return; // skip own echoes
        setMessages(prev =>
          prev.find(m => m.id === payload.id) ? prev : [...prev, payload]
        );
        // Mark as read immediately
        _supabase.from("messages").update({ is_read: true }).eq("id", payload.id).then(() => {});
        // Delete the notification that the API created (user is already in chat)
        _supabase.from("notifications")
          .delete()
          .eq("user_id", myId)
          .eq("type", "message")
          .filter("data->conversation_id", "eq", conversationId)
          .then(() => {});
      })
      // ── Fallback: postgres_changes catches any messages that arrived
      //    while the broadcast channel wasn't yet subscribed (reconnect etc.)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages",
          filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const msg = payload.new as Msg;
          if (msg.sender_id === myId) return; // already in state optimistically
          setMessages(prev =>
            prev.find(m => m.id === msg.id) ? prev : [...prev, msg]
          );
          _supabase.from("messages").update({ is_read: true }).eq("id", msg.id).then(() => {});
        }
      )
      // ── Auto-suppress incoming message notifications while in chat ──
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications",
          filter: `user_id=eq.${myId}` },
        (payload) => {
          const n = payload.new as any;
          if (n.type === "message" && n.data?.conversation_id === conversationId) {
            _supabase.from("notifications").delete().eq("id", n.id).then(() => {});
          }
        }
      )
      .subscribe();

    broadcastChannelRef.current = ch;
    return () => {
      broadcastChannelRef.current = null;
      _supabase.removeChannel(ch);
    };
  }, [myId, conversationId]);

  // ── Scroll on new messages ─────────────────────────────────────────────────
  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  // ── Close attach panel on outside click ───────────────────────────────────
  useEffect(() => {
    if (!showAttach) return;
    const handler = (e: MouseEvent) => {
      if (attachRef.current && !attachRef.current.contains(e.target as Node)) setShowAttach(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showAttach]);

  // ── Send text message ──────────────────────────────────────────────────────
  const sendMessage = async () => {
    if (!text.trim() || sending || !myId) return;
    const content = text.trim();
    setText("");
    setSending(true);
    const tempId = `temp-${Date.now()}`;
    setMessages(prev => [...prev, { id: tempId, content, sender_id: myId, created_at: new Date().toISOString(), is_read: false, msg_type: "text" }]);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, content, msg_type: "text" }),
      });
      if (!res.ok) {
        setMessages(prev => prev.filter(m => m.id !== tempId)); setText(content);
      } else {
        const inserted = await res.json();
        // Replace optimistic temp message with real DB record
        setMessages(prev => prev.map(m => m.id === tempId ? { ...inserted } : m));
        // Broadcast to receiver's channel for instant delivery (no polling needed)
        broadcastChannelRef.current?.send({
          type: "broadcast", event: "new_message", payload: inserted,
        });
      }
    } catch { setMessages(prev => prev.filter(m => m.id !== tempId)); setText(content); }
    setSending(false);
    inputRef.current?.focus();
  };

  // ── Send item card ────────────────────────────────────────────────────────
  const sendItem = async (item: Item) => {
    if (!myId) return;
    setShowAttach(false);
    const tempId = `temp-item-${Date.now()}`;
    const content = `📦 ${item.title}`;
    setMessages(prev => [...prev, { id: tempId, content, sender_id: myId, created_at: new Date().toISOString(), is_read: false, msg_type: "item", item_id: item.id, item_title: item.title, item_image: item.images?.[0] ?? "", item_status: item.status }]);
    try {
      const res = await fetch("/api/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, content, msg_type: "item", item_id: item.id, item_title: item.title, item_image: item.images?.[0] ?? "", item_status: item.status }),
      });
      if (!res.ok) { setMessages(prev => prev.filter(m => m.id !== tempId)); }
      else {
        const inserted = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? { ...inserted } : m));
        broadcastChannelRef.current?.send({
          type: "broadcast", event: "new_message", payload: inserted,
        });
      }
    } catch { setMessages(prev => prev.filter(m => m.id !== tempId)); }
  };

  // ── Send location pin ─────────────────────────────────────────────────────
  const sendLocation = async () => {
    if (!myId || !pickedLoc || !pickedLoc.lat) return;
    setShowAttach(false);
    const tempId = `temp-loc-${Date.now()}`;
    const content = `📍 ${pickedLoc.label}`;
    const locData = { lat: pickedLoc.lat, lng: pickedLoc.lng, label: pickedLoc.label };
    setMessages(prev => [...prev, { id: tempId, content, sender_id: myId, created_at: new Date().toISOString(), is_read: false, msg_type: "location", ...locData } as any]);
    try {
      const res = await fetch("/api/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, content, msg_type: "location", item_id: null, item_title: pickedLoc.label, item_image: `${pickedLoc.lat},${pickedLoc.lng}`, item_status: "location" }),
      });
      if (!res.ok) { setMessages(prev => prev.filter(m => m.id !== tempId)); }
      else {
        const inserted = await res.json();
        setMessages(prev => prev.map(m => m.id === tempId ? { ...inserted, msg_type: "location" } : m));
        broadcastChannelRef.current?.send({
          type: "broadcast", event: "new_message",
          payload: { ...inserted, msg_type: "location" },
        });
      }
    } catch { setMessages(prev => prev.filter(m => m.id !== tempId)); }
    setPickedLoc(null);
  };

  const otherName     = other?.full_name || other?.username || "User";
  const otherInitials = otherName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  if (loading) return (
    <div style={{ height:"100vh", background:"var(--bg)", display:"flex", flexDirection:"column" }}>
      <Navbar />
      <div style={{ flex:1, maxWidth:"720px", width:"100%", margin:"0 auto", padding:"0 16px", display:"flex", flexDirection:"column" }}>
        <div style={{ height:"64px", background:"var(--card)", borderBottom:"1px solid var(--border)", marginBottom:"20px", animation:"pulse 1.5s ease infinite" }} />
        {[{w:"55%",me:false},{w:"40%",me:true},{w:"65%",me:false},{w:"48%",me:true}].map((s,i) => (
          <div key={i} style={{ display:"flex", justifyContent:s.me?"flex-end":"flex-start", marginBottom:"10px" }}>
            <div style={{ width:s.w, height:"44px", borderRadius:"18px", background:"var(--card)", border:"1px solid var(--border)", animation:"pulse 1.5s ease infinite" }} />
          </div>
        ))}
      </div>
      <style dangerouslySetInnerHTML={{__html:`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}}/>
    </div>
  );

  return (
    <div style={{ height:"100vh", background:"var(--bg)", display:"flex", flexDirection:"column", overflow:"hidden", position:"relative" }}>
      {/* Subtle background pattern */}
      <svg style={{ position:"fixed", inset:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0, opacity:.028 }} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="eco-pattern" x="0" y="0" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M20 10 L28 18 L24 18 Q24 28 14 28 L14 24 Q20 24 20 18 L16 18 Z" fill="#16a34a"/>
            <path d="M10 30 L2 22 L6 22 Q6 12 16 12 L16 16 Q10 16 10 22 L14 22 Z" fill="#16a34a"/>
            <path d="M70 8 Q82 8 82 20 Q82 32 70 32 Q70 20 58 20 Q58 8 70 8 Z" fill="#22c55e"/>
            <line x1="70" y1="32" x2="70" y2="40" stroke="#22c55e" strokeWidth="1.5"/>
            <circle cx="20" cy="80" r="14" fill="none" stroke="#16a34a" strokeWidth="1.2"/>
            <ellipse cx="20" cy="80" rx="6" ry="14" fill="none" stroke="#16a34a" strokeWidth=".8"/>
            <line x1="6" y1="80" x2="34" y2="80" stroke="#16a34a" strokeWidth=".8"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#eco-pattern)"/>
      </svg>
      <Navbar />

      {/* ── Two-column layout: left profile panel + right chat ── */}
      <div style={{ flex:1, display:"flex", minHeight:0, zIndex:1, position:"relative" }}>

        {/* ── LEFT SIDEBAR — other user's profile card ── */}
        <div className="conv-sidebar">
          <div style={{ padding:"24px 20px", display:"flex", flexDirection:"column", gap:"16px", height:"100%", overflowY:"auto" }}>
            {/* Avatar + name */}
            <div style={{ textAlign:"center" }}>
              <AvatarImage
                src={other?.avatar_url}
                name={otherName}
                size={90}
                style={{ margin:"0 auto 12px", border:"3px solid var(--border)" }}
              />
              <h2 style={{ fontSize:"17px", fontWeight:900, color:"var(--text)", margin:"0 0 3px" }}>{otherName}</h2>
              {other?.username && (
                <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 6px" }}>@{other.username}</p>
              )}
              {/* Online indicator */}
              <div style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"3px 10px", borderRadius:"100px", background:"rgba(34,197,94,.1)", border:"1px solid rgba(34,197,94,.2)" }}>
                <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:"#22c55e", display:"inline-block" }}/>
                <span style={{ fontSize:"11px", color:"#16a34a", fontWeight:600 }}>EcoSwap member</span>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
              {[
                { label:"Swaps", value: other?.total_swaps ?? 0 },
                { label:"Rating", value: other?.rating ? Number(other.rating).toFixed(1) : "—" },
              ].map(s => (
                <div key={s.label} style={{ background:"var(--hover)", borderRadius:"12px", padding:"10px", textAlign:"center" }}>
                  <p style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", margin:"0 0 2px" }}>{s.value}</p>
                  <p style={{ fontSize:"10px", color:"var(--muted)", margin:0, fontWeight:600, textTransform:"uppercase", letterSpacing:".5px" }}>{s.label}</p>
                </div>
              ))}
            </div>

            {/* Location */}
            {other?.location && (
              <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 12px", background:"var(--hover)", borderRadius:"10px" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:500 }}>{other.location}</span>
              </div>
            )}

            {/* Verified badge */}
            {other?.is_verified && (
              <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 12px", background:"#f0fdf4", borderRadius:"10px", border:"1px solid #bbf7d0" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                <span style={{ fontSize:"12px", color:"#15803d", fontWeight:700 }}>Verified Member</span>
              </div>
            )}

            {/* View profile link */}
            {other?.id && (
              <Link href={`/users/${other.id}`}
                style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:"6px", padding:"10px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--card)", color:"var(--text)", fontSize:"13px", fontWeight:700, textDecoration:"none", transition:"border-color .15s, color .15s", marginTop:"auto" }}
                onMouseEnter={e=>{(e.currentTarget as HTMLAnchorElement).style.borderColor="#16a34a";(e.currentTarget as HTMLAnchorElement).style.color="#16a34a";}}
                onMouseLeave={e=>{(e.currentTarget as HTMLAnchorElement).style.borderColor="var(--border)";(e.currentTarget as HTMLAnchorElement).style.color="var(--text)";}}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                View Full Profile
              </Link>
            )}
          </div>
        </div>

        {/* ── RIGHT — chat column ── */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0, minHeight:0 }}>

        {/* ── Chat Header ── */}
        <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"12px 16px", background:"var(--card)", borderBottom:"1px solid var(--border)", flexShrink:0, boxShadow:"0 1px 8px rgba(0,0,0,.06)" }}>
          <Link href="/messages" style={{ display:"flex", alignItems:"center", justifyContent:"center", width:"34px", height:"34px", borderRadius:"10px", border:"1.5px solid var(--border)", textDecoration:"none", color:"var(--muted)", flexShrink:0, background:"var(--hover)", transition:"border-color .15s" }}
            onMouseEnter={e=>((e.currentTarget as HTMLAnchorElement).style.borderColor="#16a34a")}
            onMouseLeave={e=>((e.currentTarget as HTMLAnchorElement).style.borderColor="var(--border)")}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </Link>
          {/* Avatar — clickable on mobile to open sidebar */}
          <div className="conv-avatar-btn" onClick={() => setMobileSidebarOpen(true)} title="View profile">
            <AvatarImage src={other?.avatar_url} name={otherName} size={42} style={{ boxShadow:"0 2px 8px rgba(22,163,74,.25)" }} />
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:0, letterSpacing:"-.2px" }}>{otherName}</p>
            <div style={{ display:"flex", alignItems:"center", gap:"5px" }}>
              <span style={{ width:"7px", height:"7px", borderRadius:"50%", background:"#22c55e", display:"inline-block" }}/>
              <span style={{ fontSize:"11px", color:"#16a34a", fontWeight:600 }}>EcoSwap member</span>
            </div>
          </div>
          {/* Info icon — shown only on mobile to hint the avatar is tappable */}
          <button className="conv-info-btn" onClick={() => setMobileSidebarOpen(true)}
            style={{ width:"34px", height:"34px", borderRadius:"10px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--muted)", cursor:"pointer", display:"none", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </button>
        </div>

        {/* ── Mobile profile sidebar drawer ── */}
        {mobileSidebarOpen && (
          <>
            {/* Backdrop */}
            <div className="conv-mob-backdrop" onClick={() => setMobileSidebarOpen(false)} />
            {/* Drawer */}
            <div className="conv-mob-drawer">
              {/* Drag handle */}
              <div style={{ width:"40px", height:"4px", borderRadius:"100px", background:"var(--border)", margin:"10px auto 16px" }} />
              {/* Close */}
              <button onClick={() => setMobileSidebarOpen(false)}
                style={{ position:"absolute", top:"14px", right:"16px", width:"30px", height:"30px", borderRadius:"9px", border:"none", background:"var(--hover)", color:"var(--muted)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>

              {/* Profile content — same as desktop sidebar */}
              <div style={{ padding:"0 20px 28px", display:"flex", flexDirection:"column", gap:"16px", overflowY:"auto" }}>
                <div style={{ textAlign:"center" }}>
                  <AvatarImage src={other?.avatar_url} name={otherName} size={90}
                    style={{ margin:"0 auto 12px", border:"3px solid var(--border)" }} />
                  <h2 style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", margin:"0 0 3px" }}>{otherName}</h2>
                  {other?.username && <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 8px" }}>@{other.username}</p>}
                  <div style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"3px 10px", borderRadius:"100px", background:"rgba(34,197,94,.1)", border:"1px solid rgba(34,197,94,.2)" }}>
                    <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:"#22c55e", display:"inline-block" }}/>
                    <span style={{ fontSize:"11px", color:"#16a34a", fontWeight:600 }}>EcoSwap member</span>
                  </div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
                  {[{ label:"Swaps", value: other?.total_swaps ?? 0 }, { label:"Rating", value: other?.rating ? Number(other.rating).toFixed(1) : "—" }].map(s => (
                    <div key={s.label} style={{ background:"var(--hover)", borderRadius:"12px", padding:"10px", textAlign:"center" }}>
                      <p style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", margin:"0 0 2px" }}>{s.value}</p>
                      <p style={{ fontSize:"10px", color:"var(--muted)", margin:0, fontWeight:600, textTransform:"uppercase", letterSpacing:".5px" }}>{s.label}</p>
                    </div>
                  ))}
                </div>
                {other?.location && (
                  <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 12px", background:"var(--hover)", borderRadius:"10px" }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:500 }}>{other.location}</span>
                  </div>
                )}
                {other?.is_verified && (
                  <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 12px", background:"#f0fdf4", borderRadius:"10px", border:"1px solid #bbf7d0" }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    <span style={{ fontSize:"12px", color:"#15803d", fontWeight:700 }}>Verified Member</span>
                  </div>
                )}
                {other?.id && (
                  <Link href={`/users/${other.id}`} onClick={() => setMobileSidebarOpen(false)}
                    style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:"6px", padding:"12px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--card)", color:"var(--text)", fontSize:"13px", fontWeight:700, textDecoration:"none" }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    View Full Profile
                  </Link>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Messages Area ── */}
        <div style={{ flex:1, overflowY:"auto", padding:"20px 16px", display:"flex", flexDirection:"column", gap:"4px" }}>
          {messages.length === 0 && (
            <div style={{ textAlign:"center", padding:"48px 16px", color:"var(--muted)", marginTop:"auto", marginBottom:"auto" }}>
              <div style={{ width:"64px", height:"64px", borderRadius:"50%", background:"var(--hover)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 14px", border:"1px solid var(--border)" }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
              </div>
              <p style={{ fontSize:"15px", fontWeight:800, margin:"0 0 6px", color:"var(--text)" }}>Start the conversation</p>
              <p style={{ fontSize:"12px", margin:0, lineHeight:1.6 }}>Say hi to {otherName}, ask about their item, or share yours!</p>
            </div>
          )}

          {messages.map((msg, idx) => {
            const isMe       = msg.sender_id === myId;
            const isTemp     = msg.id.startsWith("temp-");
            const isItem     = msg.msg_type === "item";
            const isLocation = msg.msg_type === "location";
            const showTime   = idx === 0 || (new Date(msg.created_at).getTime() - new Date(messages[idx-1].created_at).getTime()) > 5 * 60 * 1000;
            const showAvatar = !isMe && (idx === messages.length-1 || messages[idx+1]?.sender_id !== msg.sender_id);

            // Parse location from item_image field (stored as "lat,lng")
            let locLat = 0, locLng = 0, locLabel = "";
            if (isLocation) {
              const coords = msg.item_image?.split(",");
              locLat = parseFloat(coords?.[0] ?? "0");
              locLng = parseFloat(coords?.[1] ?? "0");
              locLabel = msg.item_title ?? msg.content.replace("📍 ","");
            }

            return (
              <div key={msg.id}>
                {showTime && (
                  <p style={{ textAlign:"center", fontSize:"10px", color:"var(--muted)", margin:"12px 0 8px", fontWeight:600, letterSpacing:".3px" }}>
                    {timeLabel(msg.created_at)}
                  </p>
                )}
                <div style={{ display:"flex", justifyContent:isMe?"flex-end":"flex-start", alignItems:"flex-end", gap:"8px", marginBottom:"2px" }}>
                  {!isMe && (
                    <div style={{ width:"28px", height:"28px", flexShrink:0, visibility: showAvatar ? "visible" : "hidden" }}>
                      <AvatarImage src={other?.avatar_url} name={otherName} size={28} />
                    </div>
                  )}

                  {/* ── Location pin message ── */}
                  {isLocation ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${locLat},${locLng}`}
                      target="_blank" rel="noopener noreferrer"
                      style={{ textDecoration:"none", maxWidth:"72%" }}>
                      <div style={{
                        borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                        overflow:"hidden", opacity: isTemp ? 0.6 : 1,
                        border:"1px solid var(--border)", background:"var(--card)",
                        boxShadow:"0 2px 12px rgba(0,0,0,.08)", minWidth:"200px",
                        transition:"transform .15s, box-shadow .15s",
                      }}
                        onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.transform="translateY(-2px)";(e.currentTarget as HTMLDivElement).style.boxShadow="0 6px 20px rgba(0,0,0,.14)";}}
                        onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.transform="";(e.currentTarget as HTMLDivElement).style.boxShadow="0 2px 12px rgba(0,0,0,.08)";}}>
                        {/* OpenStreetMap static tile — no API key, accurate coords */}
                        <div style={{ height:"120px", background:"#e8f4f8", position:"relative", overflow:"hidden" }}>
                          <img
                            src={`https://staticmap.openstreetmap.de/staticmap.php?center=${locLat},${locLng}&zoom=15&size=400x200&maptype=mapnik&markers=${locLat},${locLng},red-pushpin`}
                            alt="map preview"
                            style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}
                            onError={e => {
                              // Fallback: plain gradient with pin icon if map tiles fail
                              (e.currentTarget as HTMLImageElement).style.display="none";
                              const parent = (e.currentTarget as HTMLImageElement).parentElement;
                              if (parent) parent.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(239,68,68,.08),rgba(59,130,246,.08))"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>`;
                            }}
                          />
                        </div>
                        <div style={{ padding:"10px 12px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:"5px", marginBottom:"3px" }}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            <span style={{ fontSize:"9px", fontWeight:900, color:"#ef4444", textTransform:"uppercase", letterSpacing:".5px" }}>Meet Location</span>
                          </div>
                          <p style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", margin:"0 0 4px", lineHeight:1.3 }}>{locLabel}</p>
                          <span style={{ fontSize:"11px", color:"#3b82f6", fontWeight:700, display:"flex", alignItems:"center", gap:"3px" }}>
                            Open in Maps
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                          </span>
                        </div>
                      </div>
                    </a>

                  ) : isItem ? (
                  /* ── Item card message ── */
                    <Link href={`/items/${msg.item_id}`} style={{ textDecoration:"none", maxWidth:"72%" }}>
                      <div style={{
                        borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                        overflow:"hidden", opacity: isTemp ? 0.6 : 1,
                        border:"1px solid var(--border)", background:"var(--card)",
                        boxShadow:"0 2px 12px rgba(0,0,0,.08)",
                        transition:"transform .15s, box-shadow .15s",
                      }}
                        onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.transform="translateY(-2px)";(e.currentTarget as HTMLDivElement).style.boxShadow="0 6px 20px rgba(0,0,0,.14)";}}
                        onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.transform="";(e.currentTarget as HTMLDivElement).style.boxShadow="0 2px 12px rgba(0,0,0,.08)";}}>
                        {msg.item_image && (
                          <div style={{ height:"130px", overflow:"hidden", background:"var(--skeleton)" }}>
                            <img src={msg.item_image} alt={msg.item_title} style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
                          </div>
                        )}
                        {!msg.item_image && (
                          <div style={{ height:"90px", background:"linear-gradient(135deg,rgba(22,163,74,.1),rgba(22,163,74,.05))", display:"flex", alignItems:"center", justifyContent:"center" }}>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.4}}><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
                          </div>
                        )}
                        <div style={{ padding:"10px 12px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                            <span style={{ fontSize:"9px", fontWeight:900, color:"var(--brand)", textTransform:"uppercase", letterSpacing:".5px" }}>ITEM</span>
                            <span style={{ width:"4px", height:"4px", borderRadius:"50%", background:"#22c55e", display:"inline-block" }}/>
                            <span style={{ fontSize:"10px", fontWeight:700, color:"#16a34a" }}>Available</span>
                          </div>
                          <p style={{ fontSize:"13px", fontWeight:800, color:"var(--text)", margin:"0 0 6px", lineHeight:1.3 }}>{msg.item_title}</p>
                          <span style={{ fontSize:"11px", color:"var(--brand)", fontWeight:700, display:"flex", alignItems:"center", gap:"3px" }}>
                            View Item
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                          </span>
                        </div>
                      </div>
                    </Link>
                  ) : (
                    /* Regular text bubble */
                    <div style={{
                      maxWidth:"72%", padding:"10px 14px",
                      borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                      background: isMe ? "linear-gradient(135deg,#16a34a,#166534)" : "var(--card)",
                      color: isMe ? "white" : "var(--text)",
                      border: isMe ? "none" : "1px solid var(--border)",
                      fontSize:"14px", lineHeight:1.55,
                      opacity: isTemp ? 0.65 : 1,
                      boxShadow: isMe ? "0 2px 8px rgba(22,163,74,.25)" : "0 1px 4px rgba(0,0,0,.06)",
                      wordBreak:"break-word",
                    }}>
                      {msg.content}
                      {isTemp && (
                        <span style={{ fontSize:"10px", opacity:.6, marginLeft:"6px" }}>
                          <svg style={{animation:"spin .8s linear infinite",display:"inline",verticalAlign:"middle"}} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* ── Combined Attach Panel (Items + Location) ── */}
        {showAttach && (
          <div ref={attachRef} style={{ borderTop:"1px solid var(--border)", background:"var(--card)", flexShrink:0, maxHeight:"380px", overflow:"hidden", display:"flex", flexDirection:"column" }}>
            {/* Tab strip inside panel */}
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 16px 0" }}>
              <div style={{ display:"flex", gap:"4px", background:"var(--hover)", padding:"3px", borderRadius:"10px" }}>
                {(["items","location"] as const).map(tab => (
                  <button key={tab} onClick={() => setAttachTab(tab)}
                    style={{ padding:"6px 14px", borderRadius:"7px", border:"none", cursor:"pointer", fontSize:"12px", fontWeight:700,
                      background: attachTab === tab ? "var(--card)" : "transparent",
                      color: attachTab === tab ? "var(--text)" : "var(--muted)",
                      boxShadow: attachTab === tab ? "0 1px 4px rgba(0,0,0,.08)" : "none",
                      transition:"all .15s", display:"flex", alignItems:"center", gap:"6px" }}>
                    {tab === "items" ? (
                      <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>My Listings</>
                    ) : (
                      <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>Location</>
                    )}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowAttach(false)} style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:"20px", padding:"0 4px", lineHeight:1 }}>×</button>
            </div>

            {/* Items tab */}
            {attachTab === "items" && (
              <div style={{ padding:"12px 16px", overflowY:"auto" }}>
                {myItems.length === 0 ? (
                  <p style={{ fontSize:"12px", color:"var(--muted)", margin:0 }}>No active listings. <Link href="/items/add" style={{ color:"var(--brand)", fontWeight:700 }}>List an item</Link></p>
                ) : (
                  <div style={{ display:"flex", gap:"10px", overflowX:"auto", paddingBottom:"4px" }}>
                    {myItems.map(item => (
                      <button key={item.id} onClick={() => sendItem(item)}
                        style={{ flexShrink:0, width:"120px", background:"var(--hover)", border:"1.5px solid var(--border)", borderRadius:"14px", cursor:"pointer", padding:0, overflow:"hidden", fontFamily:"inherit", transition:"border-color .15s, transform .15s" }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor="#16a34a"; (e.currentTarget as HTMLButtonElement).style.transform="translateY(-2px)"; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor="var(--border)"; (e.currentTarget as HTMLButtonElement).style.transform=""; }}>
                        <div style={{ height:"72px", background:"var(--skeleton)", overflow:"hidden" }}>
                          {item.images?.[0]
                            ? <img src={item.images[0]} alt={item.title} style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
                            : <div style={{ height:"100%", display:"flex", alignItems:"center", justifyContent:"center", opacity:.2 }}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
                              </div>}
                        </div>
                        <div style={{ padding:"7px 8px" }}>
                          <p style={{ fontSize:"11px", fontWeight:700, color:"var(--text)", margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", lineHeight:1.3 }}>{item.title}</p>
                          <p style={{ fontSize:"9px", color:"var(--muted)", margin:"2px 0 0", textTransform:"uppercase", letterSpacing:".4px" }}>{item.category}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Location tab */}
            {attachTab === "location" && (
              <div style={{ padding:"12px 16px", overflowY:"auto", flex:1 }}>
                <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 10px", lineHeight:1.5 }}>
                  Pin a meet-up spot — tap anywhere on the map, search, or use GPS. The other person can open it in Google Maps.
                </p>
                <LocationPickerMap
                  onLocationPick={loc => setPickedLoc(loc.lat ? loc : null)}
                />
                {pickedLoc && (
                  <button onClick={sendLocation}
                    style={{ marginTop:"12px", width:"100%", padding:"12px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#ef4444,#dc2626)", color:"white", fontSize:"13px", fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    Send Location
                  </button>                )}
              </div>
            )}
          </div>
        )}

        {/* ── Input Bar ── */}
        <div style={{ borderTop:"1px solid var(--border)", background:"var(--card)", padding:"12px 16px", flexShrink:0, display:"flex", alignItems:"flex-end", gap:"8px" }}>
          {/* Single + button opens combined attach panel */}
          <button
            onClick={() => setShowAttach(p => !p)}
            title="Share item or location"
            style={{ width:"42px", height:"42px", borderRadius:"13px", border:`1.5px solid ${showAttach ? "#16a34a" : "var(--border)"}`, background: showAttach ? "rgba(22,163,74,.1)" : "var(--hover)", color: showAttach ? "#16a34a" : "var(--muted)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all .15s", fontSize:"22px", fontWeight:300, lineHeight:1 }}>
            {showAttach ? "×" : "+"}
          </button>

          {/* Text input */}
          <textarea ref={inputRef} value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }}}
            placeholder={`Message ${otherName}…`}
            rows={1}
            style={{ flex:1, padding:"11px 16px", borderRadius:"20px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"14px", fontFamily:"inherit", outline:"none", resize:"none", lineHeight:1.5, maxHeight:"120px", overflowY:"auto", transition:"border-color .15s" }}
            onFocus={e => e.currentTarget.style.borderColor="#16a34a"}
            onBlur={e => e.currentTarget.style.borderColor="var(--border)"}
          />

          {/* Send button */}
          <button onClick={sendMessage} disabled={!text.trim() || sending}
            style={{ width:"44px", height:"44px", borderRadius:"50%", border:"none", flexShrink:0, background: text.trim() ? "linear-gradient(135deg,#16a34a,#166534)" : "var(--hover)", color: text.trim() ? "white" : "var(--muted)", cursor: text.trim() && !sending ? "pointer" : "not-allowed", display:"flex", alignItems:"center", justifyContent:"center", transition:"background .2s, color .2s", boxShadow: text.trim() ? "0 2px 8px rgba(22,163,74,.3)" : "none" }}>
            {sending ? (
              <svg style={{animation:"spin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            )}
          </button>
        </div>
        </div> {/* end right chat column */}
      </div> {/* end two-column layout */}

      <style dangerouslySetInnerHTML={{ __html:`
        @keyframes spin  { to { transform: rotate(360deg) } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }

        /* ── Desktop sidebar ── */
        .conv-sidebar {
          width: 260px;
          flex-shrink: 0;
          background: var(--card);
          border-right: 1px solid var(--border);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        /* Hide sidebar on narrow screens */
        @media (max-width: 860px) {
          .conv-sidebar { display: none; }
        }

        /* ── Mobile: avatar is a tap target ── */
        .conv-avatar-btn { cursor: pointer; flex-shrink: 0; }
        .conv-info-btn   { display: none !important; }
        @media (max-width: 860px) {
          .conv-info-btn { display: flex !important; }
        }

        /* ── Mobile sidebar backdrop ── */
        .conv-mob-backdrop {
          position: fixed; inset: 0; z-index: 200;
          background: rgba(0,0,0,.5);
          backdrop-filter: blur(4px);
          animation: conv-fade-in .2s ease;
        }
        @keyframes conv-fade-in { from{opacity:0} to{opacity:1} }

        /* ── Mobile sidebar drawer ── */
        .conv-mob-drawer {
          position: fixed; bottom: 0; left: 0; right: 0; z-index: 201;
          background: var(--card);
          border-radius: 24px 24px 0 0;
          border-top: 1px solid var(--border);
          box-shadow: 0 -8px 40px rgba(0,0,0,.2);
          max-height: 85vh;
          overflow-y: auto;
          animation: conv-slide-up .28s cubic-bezier(.32,1.2,.6,1);
        }
        @keyframes conv-slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}} />
    </div>
  );
}
