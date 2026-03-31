"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar/Navbar";
import { supabase } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";
import AvatarImage from "@/components/AvatarImage";
import DonationCampaignCard from "@/components/donations/DonationCampaignCard";

const URGENCY_CFG: Record<string, { bg:string; color:string; border:string; dot:string }> = {
  high:   { bg:"#fff1f2", color:"#be123c", border:"#fecdd3", dot:"#ef4444" },
  medium: { bg:"#fffbeb", color:"#b45309", border:"#fde68a", dot:"#f59e0b" },
  low:    { bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0", dot:"#22c55e" },
};

type Tab = "campaigns" | "messages";

export default function CharityDashboardPage() {
  const router   = useRouter();
  const { user: ctxUser, profile, authState } = useUserContext();

  const [charityData, setCharityData] = useState<any>(null);
  const [campaigns,   setCampaigns]   = useState<any[]>([]);
  const [tab,         setTab]         = useState<Tab>("campaigns");
  const [loading,     setLoading]     = useState(true);
  const [statusFilter, setStatusFilter] = useState("active");
  const [confirmModal, setConfirmModal] = useState<{type:"fulfill"|"reactivate"|"delete"; id:string; title:string} | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [toast, setToast] = useState<{msg:string;ok:boolean}|null>(null);

  const showToast = (msg:string, ok=true) => {
    setToast({msg,ok});
    setTimeout(() => setToast(null), 3200);
  };
  const hasInitRef = useRef(false);

  useEffect(() => {
    if (authState === "checking") return;

    if (authState === "out") {
      // Don't redirect immediately — authState can briefly be "out" right after
      // a server-side login while the session cookie is being read into the
      // browser client. Verify with getUser() (reads from server cookie) first.
      const verifyBeforeRedirect = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push("/login?redirectTo=/charity/dashboard");
        }
        // If user exists, getSession + onAuthStateChange will fire and update
        // authState to "in" — the useEffect will re-run and proceed normally.
      };
      verifyBeforeRedirect();
      return;
    }

    if (hasInitRef.current) return;
    hasInitRef.current = true;

    const init = async () => {
      try {
        // Verify this user is an approved charity
        const res  = await fetch("/api/charity/status");
        const data = await res.json();

        if (!data.isCharity) {
          router.push("/profile");
          return;
        }
        if (data.status === "PENDING") {
          router.push("/charity/pending");
          return;
        }
        if (data.status === "DECLINED") {
          router.push("/charity/pending");
          return;
        }

        setCharityData(data);

        // Fetch their campaigns
        if (ctxUser?.id) {
          const { data: camps } = await supabase
            .from("donation_campaigns")
            .select("*")
            .eq("owner_id", ctxUser.id)
            .order("created_at", { ascending: false });
          setCampaigns(camps ?? []);
        }
      } catch (err) {
        console.error("Dashboard init error:", err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [authState, ctxUser?.id, router]);

  const handleToggleStatus = (campaignId: string, newStatus: string) => {
    const camp = campaigns.find(c => c.id === campaignId);
    setConfirmModal({ type: newStatus === "fulfilled" ? "fulfill" : "reactivate", id: campaignId, title: camp?.title ?? "this campaign" });
  };

  const executeAction = async () => {
    if (!confirmModal) return;
    setActionBusy(true);
    const { type, id } = confirmModal;

    try {
      if (type === "delete") {
        // Route through API — uses admin client + ownership check, never deletes wrongly
        const res = await fetch(`/api/donations/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (res.ok) {
          setCampaigns(prev => prev.filter(c => c.id !== id));
          showToast("Campaign deleted.");
        } else {
          showToast(data.error ?? "Failed to delete. Try again.", false);
        }
      } else {
        // fulfill or reactivate — PATCH status only, never deletes
        const newStatus = type === "fulfill" ? "fulfilled" : "active";
        const res = await fetch(`/api/donations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        });
        const data = await res.json();
        if (res.ok) {
          setCampaigns(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
          showToast(type === "fulfill" ? "Marked as fulfilled! ✓" : "Campaign reactivated!");
        } else {
          showToast(data.error ?? "Failed to update. Try again.", false);
        }
      }
    } catch {
      showToast("Network error. Please try again.", false);
    }

    setActionBusy(false);
    setConfirmModal(null);
  };

  const handleDelete = async (campaignId: string) => {
    // Use modal instead of confirm()
    const camp = campaigns.find(c => c.id === campaignId);
    setConfirmModal({ type:"delete", id:campaignId, title: camp?.title ?? "this campaign" });
  };

  if (loading || authState === "checking") return <EcoSwapLoading/>;

  const filtered = statusFilter === "all" ? campaigns : campaigns.filter(c => c.status === statusFilter);
  const stats = {
    active:    campaigns.filter(c => c.status === "active").length,
    fulfilled: campaigns.filter(c => c.status === "fulfilled").length,
    total:     campaigns.length,
  };

  const name = charityData?.charityName ?? profile?.full_name ?? "Charity";
  const initials = name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar/>

      {/* ── Header banner ── */}
      <div style={{ background:"linear-gradient(135deg,#052e1a 0%,#14532d 50%,#16a34a 100%)", padding:"28px 0", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-40px", right:"-40px", width:"160px", height:"160px", borderRadius:"50%", background:"rgba(255,255,255,.05)" }}/>
        <div style={{ maxWidth:"960px", margin:"0 auto", padding:"0 24px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:"16px", flexWrap:"wrap" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"14px" }}>
            <AvatarImage src={profile?.avatar_url} name={name} size={52}/>
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"2px" }}>
                <h1 style={{ fontSize:"18px", fontWeight:900, color:"white", margin:0 }}>{name}</h1>
                <span style={{ fontSize:"10px", fontWeight:800, padding:"2px 8px", borderRadius:"100px", background:"rgba(255,255,255,.2)", color:"rgba(255,255,255,.9)", letterSpacing:".4px" }}>✓ VERIFIED ORG</span>
              </div>
              <p style={{ fontSize:"12px", color:"rgba(255,255,255,.7)", margin:0 }}>Charity Dashboard · {ctxUser?.email}</p>
            </div>
          </div>
          <Link href="/donations/new" style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"11px 20px", borderRadius:"14px", background:"white", color:"#14532d", fontSize:"14px", fontWeight:800, textDecoration:"none", boxShadow:"0 4px 14px rgba(0,0,0,.2)", flexShrink:0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Campaign
          </Link>
        </div>
      </div>

      <div style={{ maxWidth:"960px", margin:"0 auto", padding:"28px 24px" }}>

        {/* ── Stats cards ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"14px", marginBottom:"28px" }}>
          {[
            { label:"Active", value: stats.active, color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0" },
            { label:"Fulfilled", value: stats.fulfilled, color:"#1d4ed8", bg:"#eff6ff", border:"#bfdbfe" },
            { label:"Total Campaigns", value: stats.total, color:"var(--text)", bg:"var(--card)", border:"var(--border)" },
          ].map(s => (
            <div key={s.label} style={{ padding:"18px 20px", background:s.bg, borderRadius:"16px", border:`1px solid ${s.border}`, textAlign:"center" }}>
              <p style={{ fontSize:"30px", fontWeight:900, color:s.color, margin:"0 0 4px" }}>{s.value}</p>
              <p style={{ fontSize:"11px", color:"var(--muted)", fontWeight:700, margin:0, textTransform:"uppercase", letterSpacing:".4px" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div style={{ display:"flex", gap:"0", borderBottom:"2px solid var(--border)", marginBottom:"24px" }}>
          {([["campaigns","📢 Campaigns"],["messages","💬 Messages"]] as [Tab,string][]).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)}
              style={{ padding:"10px 20px", border:"none", background:"none", cursor:"pointer", fontSize:"14px", fontWeight: tab === t ? 800 : 600, color: tab === t ? "#16a34a" : "var(--muted)", borderBottom: tab === t ? "2px solid #16a34a" : "2px solid transparent", marginBottom:"-2px", transition:"color .15s" }}>
              {label}
            </button>
          ))}
        </div>

        {/* ── Campaigns tab ── */}
        {tab === "campaigns" && (
          <>
            {/* Filter chips */}
            <div style={{ display:"flex", gap:"8px", marginBottom:"20px", flexWrap:"wrap" }}>
              {[["all","All"],["active","Active"],["fulfilled","Fulfilled"],["cancelled","Cancelled"]].map(([v,l]) => (
                <button key={v} onClick={() => setStatusFilter(v)}
                  style={{ padding:"6px 14px", borderRadius:"100px", border:`1.5px solid ${statusFilter === v ? "#16a34a" : "var(--border)"}`, background: statusFilter === v ? "#f0fdf4" : "var(--card)", color: statusFilter === v ? "#16a34a" : "var(--text)", fontSize:"12px", fontWeight:700, cursor:"pointer", transition:"all .15s" }}>
                  {l}
                  <span style={{ marginLeft:"6px", fontSize:"10px", fontWeight:800, color: statusFilter === v ? "#16a34a" : "var(--muted)" }}>
                    {v === "all" ? campaigns.length : campaigns.filter(c => c.status === v).length}
                  </span>
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div style={{ padding:"60px 24px", background:"var(--card)", borderRadius:"20px", border:"1px dashed var(--border)", textAlign:"center" }}>
                <p style={{ fontSize:"32px", margin:"0 0 12px" }}>📢</p>
                <p style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", margin:"0 0 6px" }}>No campaigns yet</p>
                <p style={{ fontSize:"13px", color:"var(--muted)", margin:"0 0 20px" }}>Create your first donation campaign to reach the community.</p>
                <Link href="/donations/new" style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"11px 22px", borderRadius:"14px", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, textDecoration:"none" }}>
                  + Post First Campaign
                </Link>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
                {filtered.map(c => (
                  <div key={c.id} style={{ background:"var(--card)", borderRadius:"18px", border:"1px solid var(--border)", overflow:"hidden" }}>
                    <div style={{ display:"grid", gridTemplateColumns:"auto 1fr auto", gap:"16px", padding:"16px 18px", alignItems:"center" }} className="cd-row">
                      {/* Cover image */}
                      <div style={{ width:"64px", height:"64px", borderRadius:"12px", overflow:"hidden", background:"var(--skeleton)", flexShrink:0 }}>
                        {(c.images?.[0] || c.image_url)
                          ? <img src={c.images?.[0] ?? c.image_url} alt={c.title} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                          : <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"24px" }}>📦</div>}
                      </div>
                      {/* Info */}
                      <div style={{ minWidth:0 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:"8px", flexWrap:"wrap", marginBottom:"4px" }}>
                          <h3 style={{ fontSize:"14px", fontWeight:800, color:"var(--text)", margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.title}</h3>
                          {/* Urgency badge */}
                          {c.urgency && (
                            <span style={{ fontSize:"10px", fontWeight:700, padding:"2px 7px", borderRadius:"100px", background:URGENCY_CFG[c.urgency]?.bg, color:URGENCY_CFG[c.urgency]?.color, border:`1px solid ${URGENCY_CFG[c.urgency]?.border}`, flexShrink:0 }}>
                              {c.urgency.charAt(0).toUpperCase() + c.urgency.slice(1)}
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 6px", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.description || "No description"}</p>
                        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
                          <span style={{ fontSize:"11px", color:"var(--muted)", fontWeight:600 }}>{c.category}</span>
                          {c.location && <span style={{ fontSize:"11px", color:"var(--muted)" }}>· {c.location}</span>}
                          <span style={{ fontSize:"11px", color:"var(--muted)" }}>· {c.items?.length ?? 0} items</span>
                        </div>
                      </div>
                      {/* Actions */}
                      <div style={{ display:"flex", flexDirection:"column", gap:"8px", flexShrink:0, alignItems:"flex-end" }}>
                        <span style={{ fontSize:"11px", fontWeight:800, padding:"3px 10px", borderRadius:"100px",
                          background: c.status === "active" ? "#f0fdf4" : c.status === "fulfilled" ? "#eff6ff" : "#fff1f2",
                          color:      c.status === "active" ? "#15803d" : c.status === "fulfilled" ? "#1d4ed8" : "#be123c",
                        }}>
                          {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                        </span>
                        <div style={{ display:"flex", gap:"6px" }}>
                          <Link href={`/donations/${c.id}`}
                            style={{ padding:"5px 10px", borderRadius:"8px", border:"1px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"11px", fontWeight:700, textDecoration:"none" }}>
                            View
                          </Link>
                          {c.status === "active" && (
                            <button onClick={() => handleToggleStatus(c.id, "fulfilled")}
                              style={{ padding:"5px 10px", borderRadius:"8px", border:"1px solid #bfdbfe", background:"#eff6ff", color:"#1d4ed8", fontSize:"11px", fontWeight:700, cursor:"pointer" }}>
                              Mark Fulfilled
                            </button>
                          )}
                          {c.status === "fulfilled" && (
                            <button onClick={() => handleToggleStatus(c.id, "active")}
                              style={{ padding:"5px 10px", borderRadius:"8px", border:"1px solid #bbf7d0", background:"#f0fdf4", color:"#15803d", fontSize:"11px", fontWeight:700, cursor:"pointer" }}>
                              Reactivate
                            </button>
                          )}
                          <button onClick={() => handleDelete(c.id)}
                            style={{ padding:"5px 10px", borderRadius:"8px", border:"1px solid #fecdd3", background:"#fff1f2", color:"#be123c", fontSize:"11px", fontWeight:700, cursor:"pointer" }}>
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── Messages tab ── */}
        {tab === "messages" && (
          <div style={{ padding:"40px 24px", background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)", textAlign:"center" }}>
            <p style={{ fontSize:"28px", margin:"0 0 12px" }}>💬</p>
            <p style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", margin:"0 0 6px" }}>Messages from donors</p>
            <p style={{ fontSize:"13px", color:"var(--muted)", margin:"0 0 20px" }}>Users who want to donate can message you through the platform.</p>
            <Link href="/messages" style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"11px 22px", borderRadius:"14px", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, textDecoration:"none" }}>
              Open Messages →
            </Link>
          </div>
        )}

        {/* ── Quick links ── */}
        <div style={{ marginTop:"28px", padding:"18px 20px", background:"var(--card)", borderRadius:"16px", border:"1px solid var(--border)", display:"flex", gap:"12px", flexWrap:"wrap", alignItems:"center" }}>
          <span style={{ fontSize:"12px", fontWeight:700, color:"var(--muted)", marginRight:"4px" }}>QUICK LINKS:</span>
          {[
            { href:`/charity/${ctxUser?.id}`, label:"Public Profile" },
            { href:"/donations/new", label:"New Campaign" },
            { href:"/messages", label:"Messages" },
            { href:"/donations", label:"Browse All" },
          ].map(l => (
            <Link key={l.href} href={l.href} style={{ fontSize:"12px", color:"var(--brand)", fontWeight:700, textDecoration:"none", padding:"5px 12px", borderRadius:"8px", border:"1px solid var(--border)", background:"var(--hover)" }}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>

      {/* ── Confirm Modal ── */}
      {confirmModal && (
        <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.6)", backdropFilter:"blur(6px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}
          onClick={() => !actionBusy && setConfirmModal(null)}>
          <div style={{ background:"var(--card)", borderRadius:"22px", border:"1px solid var(--border)", width:"100%", maxWidth:"380px", padding:"28px", boxShadow:"0 20px 60px rgba(0,0,0,.25)" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ width:"52px", height:"52px", borderRadius:"16px", margin:"0 auto 16px", display:"flex", alignItems:"center", justifyContent:"center",
              background: confirmModal.type==="delete" ? "#fff1f2" : confirmModal.type==="fulfill" ? "#eff6ff" : "#f0fdf4" }}>
              {confirmModal.type==="delete"
                ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                : confirmModal.type==="fulfill"
                ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
                : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 12a11.05 11.05 0 00-22 0zm-5 7a3 3 0 01-6 0v-7"/></svg>}
            </div>
            <h3 style={{ fontSize:"17px", fontWeight:900, color:"var(--text)", textAlign:"center", margin:"0 0 8px" }}>
              {confirmModal.type==="delete" ? "Delete Campaign?" : confirmModal.type==="fulfill" ? "Mark as Fulfilled?" : "Reactivate Campaign?"}
            </h3>
            <p style={{ fontSize:"13px", color:"var(--muted)", textAlign:"center", margin:"0 0 6px", lineHeight:1.6 }}>
              <strong style={{ color:"var(--text)" }}>{confirmModal.title}</strong>
            </p>
            <p style={{ fontSize:"12px", color:"var(--muted)", textAlign:"center", margin:"0 0 24px", lineHeight:1.6 }}>
              {confirmModal.type==="delete"
                ? "This cannot be undone. The campaign and all its data will be permanently removed."
                : confirmModal.type==="fulfill"
                ? "This will mark the campaign as fulfilled. Donors will see it as completed."
                : "This will make the campaign active again so donors can respond."}
            </p>
            <div style={{ display:"flex", gap:"10px" }}>
              <button onClick={() => setConfirmModal(null)} disabled={actionBusy}
                style={{ flex:1, padding:"11px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
                Cancel
              </button>
              <button onClick={executeAction} disabled={actionBusy}
                style={{ flex:1, padding:"11px", borderRadius:"12px", border:"none", fontSize:"13px", fontWeight:800, cursor:actionBusy?"not-allowed":"pointer", opacity:actionBusy?0.75:1,
                  background: confirmModal.type==="delete" ? "linear-gradient(135deg,#dc2626,#b91c1c)"
                    : confirmModal.type==="fulfill" ? "linear-gradient(135deg,#2563eb,#1d4ed8)"
                    : "linear-gradient(135deg,#16a34a,#166534)", color:"white" }}>
                {actionBusy ? "…" : confirmModal.type==="delete" ? "Delete" : confirmModal.type==="fulfill" ? "Mark Fulfilled" : "Reactivate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast notification ── */}
      {toast && (
        <div style={{ position:"fixed", bottom:"24px", left:"50%", transform:"translateX(-50%)", zIndex:10000, padding:"12px 20px", borderRadius:"14px", boxShadow:"0 8px 32px rgba(0,0,0,.2)", fontSize:"13px", fontWeight:700, color:"white", background:toast.ok?"linear-gradient(135deg,#16a34a,#166534)":"linear-gradient(135deg,#dc2626,#b91c1c)", display:"flex", alignItems:"center", gap:"8px", animation:"toastIn .25s ease" }}>
          {toast.ok
            ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>}
          {toast.msg}
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html:`
        @keyframes spin { to { transform:rotate(360deg) } }
        @keyframes toastIn { from { opacity:0; transform:translateX(-50%) translateY(12px) } to { opacity:1; transform:translateX(-50%) translateY(0) } }
        @media (max-width:640px) { .cd-row { grid-template-columns:1fr !important; } }
      `}}/>
    </div>
  );
}
