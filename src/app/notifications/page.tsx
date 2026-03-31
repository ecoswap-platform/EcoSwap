"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";

let _sb: ReturnType<typeof createClient> | null = null;
const getClient = () => { if (!_sb) _sb = createClient(); return _sb; };
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import { useLanguage } from "@/providers/language.context";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import {
  Bell, ArrowLeftRight, CheckCircle, XCircle, MessageCircle,
  Gift, Target, Clock, Trash2, ChevronDown,
} from "lucide-react";

interface Notification {
  id: string; type: string; title: string; body: string;
  data: any; is_read: boolean; created_at: string;
}

// ── SVG icons (no emojis) ─────────────────────────────────────────────────────
function SwapIcon({ size = 16, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/>
      <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
    </svg>
  );
}
function MsgIcon({ size = 16, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
    </svg>
  );
}

function getTypeIcon(type: string) {
  switch (type) {
    case "swap_request":  return <ArrowLeftRight size={18} strokeWidth={2} />;
    case "swap_accepted": return <CheckCircle    size={18} strokeWidth={2} />;
    case "swap_declined": return <XCircle        size={18} strokeWidth={2} />;
    case "message":       return <MessageCircle  size={18} strokeWidth={2} />;
    default:              return <Bell           size={18} strokeWidth={2} />;
  }
}

const TYPE_COLOR: Record<string, string> = {
  swap_request: "#3b82f6", swap_accepted: "#16a34a",
  swap_declined: "#dc2626", message: "#8b5cf6",
};

function timeAgo(date: string) {
  const d = date.endsWith("Z") || date.includes("+") ? new Date(date) : new Date(date + "Z");
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// ── Persistent deleted-IDs tracker (survives page refresh) ───────────────────
const DEL_KEY = "ecoswap-notif-deleted-v1";
function getDeleted(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(DEL_KEY) ?? "[]")); }
  catch { return new Set(); }
}
function saveDeleted(ids: string[]) {
  try {
    const s = getDeleted();
    ids.forEach(id => s.add(id));
    localStorage.setItem(DEL_KEY, JSON.stringify([...s]));
  } catch {}
}
// Prune stale IDs (keep only last 500 to avoid unbounded growth)
function pruneDeleted(activeIds: string[]) {
  try {
    const active = new Set(activeIds);
    const deleted = getDeleted();
    const pruned = [...deleted].filter(id => active.has(id));
    localStorage.setItem(DEL_KEY, JSON.stringify(pruned.slice(-500)));
  } catch {}
}

// ── Custom confirm modal (no browser confirm()) ───────────────────────────────
function ConfirmModal({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.55)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div style={{ background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)", width:"100%", maxWidth:"380px", padding:"28px", boxShadow:"0 20px 60px rgba(0,0,0,.25)" }}>
        <div style={{ width:"48px", height:"48px", borderRadius:"14px", background:"#fff1f2", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
          <Trash2 size={22} color="#dc2626" />
        </div>
        <p style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", textAlign:"center", margin:"0 0 8px" }}>Delete notifications?</p>
        <p style={{ fontSize:"13px", color:"var(--muted)", textAlign:"center", margin:"0 0 24px", lineHeight:1.6 }}>{message}</p>
        <div style={{ display:"flex", gap:"10px" }}>
          <button onClick={onCancel}
            style={{ flex:1, padding:"11px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={onConfirm}
            style={{ flex:1, padding:"11px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#dc2626,#b91c1c)", color:"white", fontSize:"13px", fontWeight:800, cursor:"pointer" }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

const TABS = ["All", "Swaps", "Messages"] as const;
const SWAP_FILTERS = ["All swaps", "Accepted", "Declined", "Pending"] as const;

export default function NotificationsPage() {
  const hasInitRef = useRef(false);
  const router = useRouter();
  const { t } = useLanguage();
  const { enabled: notifsEnabled, toggle: toggleNotifs } = useNotificationPrefs();
  const { user: ctxUser, authState } = useUserContext();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [swapStatuses,  setSwapStatuses]  = useState<Record<string, string>>({});
  const [loading,       setLoading]       = useState(true);
  const [activeTab,     setActiveTab]     = useState<typeof TABS[number]>("All");
  const [swapFilter,    setSwapFilter]    = useState<typeof SWAP_FILTERS[number]>("All swaps");
  const [swapDropOpen,  setSwapDropOpen]  = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userId,        setUserId]        = useState<string | null>(null);
  const [selected,      setSelected]      = useState<Set<string>>(new Set());
  const [confirm,       setConfirm]       = useState<{ message: string; onConfirm: () => void } | null>(null);

  // ── Delete via server route (bypasses RLS) ────────────────────────────────
  const deleteFromServer = useCallback(async (ids: string[], all?: boolean) => {
    saveDeleted(ids); // track locally immediately so refetch can't bring them back
    try {
      await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(all ? { all: true } : { ids }),
      });
    } catch (err) {
      console.warn("Notification server delete failed:", err);
    }
  }, []);

  const fetchAll = useCallback(async (uid: string) => {
    const { data } = await getClient()
      .from("notifications").select("*").eq("user_id", uid)
      .order("created_at", { ascending: false });
    if (!data) return;

    // Filter out locally-tracked deleted IDs so they never re-appear
    const deleted = getDeleted();
    const visible = data.filter(n => !deleted.has(n.id));
    setNotifications(visible);

    // Prune stale entries (IDs that no longer exist in DB at all)
    pruneDeleted(data.map(n => n.id));

    const swapIds = visible.filter(n => n.type === "swap_request" && n.data?.swap_request_id).map(n => n.data.swap_request_id);
    if (swapIds.length > 0) {
      const { data: swaps } = await getClient().from("swap_requests").select("id, status").in("id", swapIds);
      if (swaps) {
        const map: Record<string, string> = {};
        swaps.forEach(s => { map[s.id] = s.status; });
        setSwapStatuses(map);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authState === "checking") return;
    if (authState === "out") { router.push("/login"); return; }
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    const uid = ctxUser!.id;
    let channel: any = null;
    setUserId(uid);

    const init = async () => {
      await fetchAll(uid);
      await getClient().from("notifications").update({ is_read: true }).eq("user_id", uid).eq("is_read", false);
      channel = getClient().channel(`notifs-${uid}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` },
          (payload) => {
            const n = payload.new as Notification;
            if (!getDeleted().has(n.id)) {
              setNotifications(prev => [n, ...prev]);
              getClient().from("notifications").update({ is_read: true }).eq("id", n.id).then(() => {});
            }
          })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` },
          (payload) => {
            setNotifications(prev => prev.filter(n => n.id !== (payload.old as any).id));
          })
        .subscribe();
    };
    init();
    const timer = setInterval(() => fetchAll(uid), 30000);
    return () => { clearInterval(timer); if (channel) getClient().removeChannel(channel); };
  }, [authState, ctxUser?.id, fetchAll]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Tab + swap sub-filter ─────────────────────────────────────────────────
  const filtered = notifications.filter(n => {
    if (activeTab === "Messages") return n.type === "message";
    if (activeTab === "Swaps") {
      if (!["swap_request","swap_accepted","swap_declined"].includes(n.type)) return false;
      if (swapFilter === "All swaps") return true;
      if (swapFilter === "Accepted") {
        if (n.type === "swap_accepted") return true;
        if (n.type === "swap_request") return swapStatuses[n.data?.swap_request_id] === "accepted";
        return false;
      }
      if (swapFilter === "Declined") {
        if (n.type === "swap_declined") return true;
        if (n.type === "swap_request") return swapStatuses[n.data?.swap_request_id] === "declined";
        return false;
      }
      if (swapFilter === "Pending") {
        return n.type === "swap_request" && (!swapStatuses[n.data?.swap_request_id] || swapStatuses[n.data?.swap_request_id] === "pending");
      }
      return true;
    }
    return true; // "All"
  });

  const counts = {
    "All":      notifications.length,
    "Swaps":    notifications.filter(n => ["swap_request","swap_accepted","swap_declined"].includes(n.type)).length,
    "Messages": notifications.filter(n => n.type === "message").length,
  };

  // ── Selection ─────────────────────────────────────────────────────────────
  const toggleSelect = (id: string) =>
    setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  const selectAll = () =>
    setSelected(filtered.length > 0 && filtered.every(n => selected.has(n.id)) ? new Set() : new Set(filtered.map(n => n.id)));
  const allFilteredSelected = filtered.length > 0 && filtered.every(n => selected.has(n.id));

  // ── Deletes ───────────────────────────────────────────────────────────────
  const doDelete = async (ids: string[]) => {
    if (!ids.length) return;
    setNotifications(prev => prev.filter(n => !ids.includes(n.id)));
    setSelected(prev => { const s = new Set(prev); ids.forEach(id => s.delete(id)); return s; });
    await deleteFromServer(ids);
  };

  const handleDeleteSelected = () => {
    const ids = [...selected];
    setConfirm({
      message: `Permanently delete ${ids.length} selected notification${ids.length > 1 ? "s" : ""}?`,
      onConfirm: () => { setConfirm(null); doDelete(ids); },
    });
  };

  const handleClearTab = () => {
    const ids = filtered.map(n => n.id);
    if (!ids.length) return;
    setConfirm({
      message: `Permanently delete all ${ids.length} notification${ids.length > 1 ? "s" : ""} in this tab?`,
      onConfirm: () => { setConfirm(null); doDelete(ids); },
    });
  };

  const handleDeleteOne = (id: string) => {
    setConfirm({
      message: "Permanently delete this notification?",
      onConfirm: () => { setConfirm(null); doDelete([id]); },
    });
  };

  // ── Swap actions ──────────────────────────────────────────────────────────
  const handleAccept = async (notif: Notification) => {
    const swapId = notif.data?.swap_request_id;
    if (!swapId) return;
    setActionLoading(swapId);
    const res = await fetch("/api/swaps/respond", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ swap_request_id: swapId, action: "accepted" }) });
    setActionLoading(null);
    if (res.ok) setSwapStatuses(p => ({ ...p, [swapId]: "accepted" }));
  };

  const handleDecline = async (notif: Notification) => {
    const swapId = notif.data?.swap_request_id;
    if (!swapId) return;
    setActionLoading(swapId);
    const res = await fetch("/api/swaps/respond", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ swap_request_id: swapId, action: "declined" }) });
    setActionLoading(null);
    if (res.ok) setSwapStatuses(p => ({ ...p, [swapId]: "declined" }));
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar />

      {confirm && <ConfirmModal message={confirm.message} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}

      {/* Paused banner */}
      {!notifsEnabled && (
        <div style={{ maxWidth:"760px", margin:"12px auto 0", padding:"0 20px" }}>
          <div style={{ background:"#fffbeb", border:"1px solid #fde68a", borderRadius:"14px", padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:"12px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
              <Bell size={15} color="#b45309" />
              <p style={{ fontSize:"13px", fontWeight:600, color:"#92400e", margin:0 }}>Notifications are paused — you may have missed some alerts.</p>
            </div>
            <button onClick={toggleNotifs} style={{ flexShrink:0, padding:"6px 14px", borderRadius:"100px", border:"none", background:"#f59e0b", color:"white", fontSize:"12px", fontWeight:700, cursor:"pointer" }}>Turn On</button>
          </div>
        </div>
      )}

      {/* Header + tabs */}
      <div style={{ background: "var(--card)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto", padding: "20px 20px 0" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", gap: "12px" }}>
            <div>
              <h1 style={{ fontSize: "22px", fontWeight: 900, color: "var(--text)", margin: 0 }}>Notifications</h1>
              <p style={{ fontSize: "12px", color: "var(--muted)", margin: "3px 0 0" }}>Updates on swaps, messages and activity</p>
            </div>
            <div style={{ display:"flex", gap:"8px", alignItems:"center" }}>
              {selected.size > 0 && (
                <button onClick={handleDeleteSelected}
                  style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 14px", borderRadius:"10px", border:"none", background:"linear-gradient(135deg,#dc2626,#b91c1c)", color:"white", fontSize:"12px", fontWeight:700, cursor:"pointer" }}>
                  <Trash2 size={13} /> Delete {selected.size}
                </button>
              )}
              {filtered.length > 0 && (
                <button onClick={handleClearTab}
                  style={{ display:"flex", alignItems:"center", gap:"6px", fontSize:"12px", fontWeight:700, color:"#dc2626", background:"#fff1f2", border:"1px solid #fecdd3", borderRadius:"10px", padding:"7px 14px", cursor:"pointer" }}>
                  <Trash2 size={13} /> Clear {activeTab === "All" ? "All" : activeTab}
                </button>
              )}
            </div>
          </div>

          {/* Select all + swap sub-filter row — always visible when in Swaps tab */}
          {!loading && (filtered.length > 0 || activeTab === "Swaps") && (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingBottom:"10px" }}>
              <label style={{ display:"flex", alignItems:"center", gap:"8px", cursor:"pointer", userSelect:"none" }}>
                {filtered.length > 0 && (
                  <>
                    <div onClick={selectAll} style={{
                      width:"18px", height:"18px", borderRadius:"5px", flexShrink:0,
                      border:`2px solid ${allFilteredSelected ? "#16a34a" : "var(--border)"}`,
                      background: allFilteredSelected ? "#16a34a" : "transparent",
                      display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", transition:"all .15s",
                    }}>
                      {allFilteredSelected && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                    <span style={{ fontSize:"12px", fontWeight:600, color:"var(--muted)" }}>{selected.size > 0 ? `${selected.size} selected` : "Select all"}</span>
                  </>
                )}
              </label>

              {/* Swap sub-filter dropdown — always shown on Swaps tab */}
              {activeTab === "Swaps" && (
                <div style={{ position:"relative" }}>
                  <button onClick={() => setSwapDropOpen(p => !p)}
                    style={{ display:"flex", alignItems:"center", gap:"6px", padding:"7px 12px", borderRadius:"10px", border:"1.5px solid var(--border)", background:"var(--card)", fontSize:"12px", fontWeight:700, color:"var(--text)", cursor:"pointer", transition:"border-color .15s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.borderColor="#16a34a"}
                    onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor="var(--border)"}>
                    {swapFilter === "All swaps" && <ArrowLeftRight size={12} />}
                    {swapFilter === "Accepted"  && <CheckCircle   size={12} color="#16a34a" />}
                    {swapFilter === "Declined"  && <XCircle       size={12} color="#dc2626" />}
                    {swapFilter === "Pending"   && <Clock         size={12} color="#f59e0b" />}
                    {swapFilter}
                    <ChevronDown size={13} style={{ transform: swapDropOpen ? "rotate(180deg)" : "none", transition:"transform .15s" }} />
                  </button>
                  {swapDropOpen && (
                    <div style={{ position:"absolute", right:0, top:"calc(100% + 4px)", background:"var(--card)", border:"1.5px solid var(--border)", borderRadius:"12px", boxShadow:"0 8px 24px rgba(0,0,0,.15)", zIndex:200, minWidth:"150px", overflow:"hidden" }}>
                      {SWAP_FILTERS.map(f => (
                        <button key={f} onClick={() => { setSwapFilter(f); setSwapDropOpen(false); }}
                          style={{ width:"100%", padding:"10px 14px", border:"none", background: swapFilter === f ? "var(--hover)" : "transparent", color:"var(--text)", fontSize:"12px", fontWeight: swapFilter === f ? 800 : 600, cursor:"pointer", textAlign:"left", display:"flex", alignItems:"center", gap:"8px" }}>
                          {f === "Accepted"  && <CheckCircle   size={13} color="#16a34a" />}
                          {f === "Declined"  && <XCircle       size={13} color="#dc2626" />}
                          {f === "Pending"   && <Clock         size={13} color="#f59e0b" />}
                          {f === "All swaps" && <ArrowLeftRight size={13} color="var(--muted)" />}
                          {f}
                          {swapFilter === f && (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto"}}><polyline points="20 6 9 17 4 12"/></svg>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Main tabs */}
          <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border)" }}>
            {TABS.map(tab => (
              <button key={tab} onClick={() => { setActiveTab(tab); setSelected(new Set()); setSwapDropOpen(false); }}
                style={{
                  padding: "10px 16px", border: "none", background: "none", cursor: "pointer",
                  fontSize: "13px", fontWeight: activeTab === tab ? 800 : 600,
                  color: activeTab === tab ? "var(--brand)" : "var(--muted)",
                  borderBottom: activeTab === tab ? "2px solid var(--brand)" : "2px solid transparent",
                  transition: "all .15s", display: "flex", alignItems: "center", gap: "7px", marginBottom: "-1px",
                }}>
                {tab === "Swaps" && <SwapIcon size={14} color={activeTab === tab ? "var(--brand)" : "var(--muted)"} />}
                {tab === "Messages" && <MsgIcon size={14} color={activeTab === tab ? "var(--brand)" : "var(--muted)"} />}
                {tab === "All" && <Bell size={14} color={activeTab === tab ? "var(--brand)" : "var(--muted)"} />}
                {tab}
                {counts[tab] > 0 && (
                  <span style={{
                    fontSize: "10px", fontWeight: 800, borderRadius: "100px", padding: "1px 6px",
                    background: activeTab === tab ? "rgba(22,163,74,.12)" : "var(--hover)",
                    color: activeTab === tab ? "var(--brand)" : "var(--muted)",
                  }}>{counts[tab]}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "760px", margin: "0 auto", padding: "24px 20px" }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ background: "var(--card)", borderRadius: "16px", padding: "20px", border: "1px solid var(--border)", display: "flex", gap: "14px" }}>
                <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "var(--skeleton)", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: "14px", width: "60%", borderRadius: "6px", background: "var(--skeleton)", marginBottom: "8px" }} />
                  <div style={{ height: "12px", width: "85%", borderRadius: "6px", background: "var(--skeleton)" }} />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 20px", background: "var(--card)", borderRadius: "20px", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px", opacity: .3 }}>
              <Bell size={52} strokeWidth={1.2} style={{ color: "var(--muted)" }} />
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 800, color: "var(--text)", marginBottom: "8px" }}>
              {activeTab === "All" ? "No notifications yet" : `No ${activeTab.toLowerCase()} notifications`}
            </h3>
            <p style={{ fontSize: "14px", color: "var(--muted)", marginBottom: "24px" }}>
              {activeTab === "Messages" ? "Message notifications appear here." : "Swap updates appear here."}
            </p>
            <Link href="/items" style={{ padding: "12px 24px", borderRadius: "14px", background: "var(--brand)", color: "white", fontWeight: 700, fontSize: "13px", textDecoration: "none" }}>
              Browse Items
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {filtered.map(notif => {
              const isSwapReq   = notif.type === "swap_request";
              const swapId      = notif.data?.swap_request_id;
              const swapStatus  = swapId ? (swapStatuses[swapId] ?? "pending") : null;
              const isPending   = isSwapReq && swapStatus === "pending";
              const isLoading   = actionLoading === swapId;
              const accentColor = TYPE_COLOR[notif.type] ?? "#6b7280";
              const isMessage   = notif.type === "message";
              const convId      = notif.data?.conversation_id;
              const isSelected  = selected.has(notif.id);

              return (
                <div key={notif.id} style={{
                  background: "var(--card)", borderRadius: "16px",
                  border: `1px solid ${isSelected ? "#16a34a" : "var(--border)"}`,
                  overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,.04)",
                  animation: "fadeUp .2s ease", transition: "border-color .15s",
                }}>
                  <div style={{ display: "flex" }}>
                    {/* Checkbox */}
                    <div onClick={() => toggleSelect(notif.id)}
                      style={{ width:"44px", flexShrink:0, display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:"18px", cursor:"pointer", background: isSelected ? "rgba(22,163,74,.04)" : "transparent" }}>
                      <div style={{
                        width:"18px", height:"18px", borderRadius:"5px",
                        border:`2px solid ${isSelected ? "#16a34a" : "var(--border)"}`,
                        background: isSelected ? "#16a34a" : "transparent",
                        display:"flex", alignItems:"center", justifyContent:"center", transition:"all .15s",
                      }}>
                        {isSelected && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                      </div>
                    </div>

                    {/* Accent bar */}
                    <div style={{ width:"4px", background: notif.is_read ? "var(--border)" : accentColor, flexShrink:0 }} />

                    {/* Content */}
                    <div style={{ flex:1, padding:"16px 14px 16px 12px" }}>
                      <div style={{ display:"flex", gap:"12px", alignItems:"flex-start" }}>
                        <div style={{ width:"42px", height:"42px", borderRadius:"12px", background:`${accentColor}18`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color:accentColor }}>
                          {getTypeIcon(notif.type)}
                        </div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:"8px", marginBottom:"3px" }}>
                            <h3 style={{ fontSize:"14px", fontWeight:800, color:"var(--text)", margin:0, lineHeight:1.3 }}>{notif.title}</h3>
                            <div style={{ display:"flex", alignItems:"center", gap:"8px", flexShrink:0 }}>
                              <span style={{ fontSize:"11px", color:"var(--muted)", fontWeight:600, display:"flex", alignItems:"center", gap:"3px" }}>
                                <Clock size={10} strokeWidth={2} />{timeAgo(notif.created_at)}
                              </span>
                              <button onClick={() => handleDeleteOne(notif.id)} title="Delete"
                                style={{ width:"24px", height:"24px", borderRadius:"6px", border:"none", background:"transparent", color:"var(--muted)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"background .15s, color .15s" }}
                                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background="#fff1f2"; (e.currentTarget as HTMLButtonElement).style.color="#dc2626"; }}
                                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background="transparent"; (e.currentTarget as HTMLButtonElement).style.color="var(--muted)"; }}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          <p style={{ fontSize:"13px", color:"var(--muted)", margin:"0 0 10px", lineHeight:1.5 }}>{notif.body}</p>

                          {notif.data?.offered_item_title && (
                            <div style={{ display:"flex", alignItems:"center", gap:"8px", flexWrap:"wrap", padding:"8px 10px", background:"var(--hover)", borderRadius:"12px", marginBottom:"12px" }}>
                              {/* Offered item chip */}
                              <Link href={notif.data.offered_item_id ? `/items/${notif.data.offered_item_id}` : "#"}
                                style={{ display:"flex", alignItems:"center", gap:"7px", padding:"5px 10px 5px 5px", borderRadius:"10px", background:"var(--card)", border:"1px solid var(--border)", textDecoration:"none", transition:"border-color .15s", flexShrink:0 }}
                                onMouseEnter={e=>(e.currentTarget as HTMLAnchorElement).style.borderColor="#16a34a"}
                                onMouseLeave={e=>(e.currentTarget as HTMLAnchorElement).style.borderColor="var(--border)"}>
                                {notif.data.offered_item_image
                                  ? <img src={notif.data.offered_item_image} alt="" style={{ width:"30px", height:"30px", borderRadius:"6px", objectFit:"cover", flexShrink:0 }} />
                                  : <div style={{ width:"30px", height:"30px", borderRadius:"6px", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><Gift size={13} strokeWidth={2} color="white"/></div>}
                                <span style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", maxWidth:"120px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{notif.data.offered_item_title}</span>
                              </Link>

                              <ArrowLeftRight size={13} style={{ color:"var(--muted)", flexShrink:0 }} />

                              {/* Wanted item chip */}
                              <Link href={notif.data.wanted_item_id ? `/items/${notif.data.wanted_item_id}` : "#"}
                                style={{ display:"flex", alignItems:"center", gap:"7px", padding:"5px 10px 5px 5px", borderRadius:"10px", background:"var(--card)", border:"1px solid var(--border)", textDecoration:"none", transition:"border-color .15s", flexShrink:0 }}
                                onMouseEnter={e=>(e.currentTarget as HTMLAnchorElement).style.borderColor="#3b82f6"}
                                onMouseLeave={e=>(e.currentTarget as HTMLAnchorElement).style.borderColor="var(--border)"}>
                                {notif.data.wanted_item_image
                                  ? <img src={notif.data.wanted_item_image} alt="" style={{ width:"30px", height:"30px", borderRadius:"6px", objectFit:"cover", flexShrink:0 }} />
                                  : <div style={{ width:"30px", height:"30px", borderRadius:"6px", background:"#eff6ff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><Target size={13} strokeWidth={2} color="#3b82f6"/></div>}
                                <span style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", maxWidth:"120px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{notif.data.wanted_item_title}</span>
                              </Link>
                            </div>
                          )}

                          {isMessage && convId && (
                            <button onClick={() => router.push(`/messages/${convId}`)}
                              style={{ display:"inline-flex", alignItems:"center", gap:"6px", padding:"8px 14px", borderRadius:"10px", border:"none", background:"linear-gradient(135deg,#7c3aed,#6d28d9)", color:"white", fontSize:"12px", fontWeight:700, cursor:"pointer" }}>
                              <MessageCircle size={13} strokeWidth={2} /> Open Chat
                            </button>
                          )}

                          {isPending && (
                            <div style={{ display:"flex", gap:"10px" }}>
                              <button onClick={() => handleAccept(notif)} disabled={isLoading}
                                style={{ flex:1, padding:"10px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, cursor:isLoading?"not-allowed":"pointer", opacity:isLoading?.7:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"6px" }}>
                                {isLoading ? <Clock size={14} strokeWidth={2} style={{animation:"spin 1s linear infinite"}} /> : <CheckCircle size={14} strokeWidth={2} />}
                                Accept Swap
                              </button>
                              <button onClick={() => handleDecline(notif)} disabled={isLoading}
                                style={{ flex:1, padding:"10px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"#dc2626", fontSize:"13px", fontWeight:800, cursor:isLoading?"not-allowed":"pointer", opacity:isLoading?.7:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"6px" }}>
                                <XCircle size={14} strokeWidth={2} /> Decline
                              </button>
                            </div>
                          )}

                          {isSwapReq && swapStatus && swapStatus !== "pending" && (
                            <div style={{ padding:"8px 14px", borderRadius:"10px", display:"inline-flex", alignItems:"center", gap:"6px",
                              background: swapStatus==="accepted" ? "#f0fdf4" : "#fff1f2",
                              border:`1px solid ${swapStatus==="accepted" ? "#bbf7d0" : "#fecdd3"}`,
                              fontSize:"12px", fontWeight:800,
                              color: swapStatus==="accepted" ? "#15803d" : "#be123c",
                            }}>
                              {swapStatus === "accepted"
                                ? <><CheckCircle size={13} strokeWidth={2} /> Accepted</>
                                : <><XCircle size={13} strokeWidth={2} /> Declined</>}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin    { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
      `}</style>
    </div>
  );
}
