"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useLanguage } from "@/providers/language.context";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";
import AvatarImage from "@/components/AvatarImage";
import AvatarCropModal from "@/components/AvatarCropModal";

// Module-level singleton — survives all React lifecycle events
const _supabase = createClient();
import Link from "next/link";
import Navbar from "@/components/navbar/Navbar";

interface UserProfile {
  id: string; full_name: string; username: string; avatar_url?: string;
  bio?: string; location?: string; total_swaps: number; rating: number;
  is_verified: boolean; created_at: string;
}
interface Item {
  id: string; title: string; category: string; images: string[];
  status: string; urgency: string; condition: string; created_at: string;
  views: number; interested: number;
}
interface SwapRequest {
  id: string; status: string; created_at: string;
  confirmed_from: boolean; confirmed_to: boolean;
  offered_item: { id: string; title: string; images: string[]; };
  wanted_item:  { id: string; title: string; images: string[]; };
  from_user:    { id: string; full_name: string; username: string; };
  to_user:      { id: string; full_name: string; username: string; };
}

function timeAgo(date: string) {
  const d = date.endsWith("Z") || date.includes("+") ? new Date(date) : new Date(date + "Z");
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 0)      return "just now";
  if (s < 60)     return "just now";
  if (s < 3600)   return `${Math.floor(s / 60)}m ago`;
  if (s < 86400)  return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
}
function joinedMonth(date: string) {
  return new Date(date).toLocaleDateString("en-IN", { month:"long", year:"numeric" });
}

const STATUS_CFG: Record<string, { bg:string; color:string; label:string; dot:string }> = {
  available: { bg:"#f0fdf4", color:"#15803d", label:"Available", dot:"#22c55e" },
  wanted:    { bg:"#fffbeb", color:"#b45309", label:"Wanted",    dot:"#f59e0b" },
  traded:    { bg:"#f3f4f6", color:"#6b7280", label:"Traded",    dot:"#9ca3af" },
};

// ── Escrow Review Modal ────────────────────────────────────────────────────────
// Handles both steps:
//   Step 1 — user confirms their side (no rating yet if partner hasn't confirmed)
//   Step 2 — both confirmed → user submits rating to finalise completion
function ReviewModal({ swap, myId, onClose, onDone }: { swap: SwapRequest; myId: string; onClose:()=>void; onDone:(status:"waiting"|"completed")=>void }) {
  const { t } = useLanguage();
  const [rating,  setRating]  = useState(5);
  const [comment, setComment] = useState("");
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");

  const partner    = swap.from_user.id === myId ? swap.to_user : swap.from_user;
  const partnerName = partner.full_name || partner.username;
  const isFrom     = swap.from_user.id === myId;
  const iConfirmed = isFrom ? swap.confirmed_from : swap.confirmed_to;
  const theyConfirmed = isFrom ? swap.confirmed_to : swap.confirmed_from;
  // If both confirmed, need rating to finalise
  const needsRating = iConfirmed && theyConfirmed;

  const handleSubmit = async () => {
    setSaving(true); setError("");
    try {
      // Always send rating — both first and second confirmer rate immediately
      const body: any = { swap_id: swap.id, rating, comment: comment.trim() };
      const res  = await fetch("/api/swaps/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      onDone(data.status === "completed" ? "completed" : "waiting");
    } catch (e: any) { setError(e.message ?? "Failed. Please try again."); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.7)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background:"var(--card)", borderRadius:"24px", border:"1px solid var(--border)", width:"100%", maxWidth:"460px", padding:"28px", boxShadow:"0 24px 64px rgba(0,0,0,.25)" }}>

        {/* Header with escrow step indicator */}
        <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"6px" }}>
          <div style={{ width:"36px", height:"36px", borderRadius:"50%", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
          </div>
          <div>
            <h2 style={{ fontSize:"17px", fontWeight:900, color:"var(--text)", margin:0 }}>
              {needsRating ? "Complete the Swap" : "Confirm Your Side"}
            </h2>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:"2px 0 0" }}>
              {needsRating
                ? `${partnerName} already confirmed — submit your rating to finalise`
                : `Both parties must confirm before the swap is marked complete`}
            </p>
          </div>
        </div>

        {/* Escrow progress bar */}
        <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"12px 14px", background:"var(--hover)", borderRadius:"12px", margin:"16px 0" }}>
          {/* Me */}
          <div style={{ flex:1, textAlign:"center" }}>
            <div style={{ width:"28px", height:"28px", borderRadius:"50%", margin:"0 auto 4px", display:"flex", alignItems:"center", justifyContent:"center",
              background: iConfirmed ? "#16a34a" : "var(--border)", transition:"background .3s" }}>
              {iConfirmed
                ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                : <span style={{ width:"10px", height:"10px", borderRadius:"50%", background:"var(--muted)", display:"block" }} />}
            </div>
            <p style={{ fontSize:"10px", fontWeight:700, color: iConfirmed ? "#16a34a" : "var(--muted)", margin:0 }}>You</p>
          </div>

          {/* Connecting line */}
          <div style={{ flex:2, height:"3px", borderRadius:"100px", position:"relative", background:"var(--border)" }}>
            <div style={{ position:"absolute", inset:0, borderRadius:"100px", background:"linear-gradient(90deg,#16a34a,#22c55e)", transform: (iConfirmed && theyConfirmed) ? "scaleX(1)" : "scaleX(0)", transformOrigin:"left", transition:"transform .5s ease" }} />
          </div>

          {/* Partner */}
          <div style={{ flex:1, textAlign:"center" }}>
            <div style={{ width:"28px", height:"28px", borderRadius:"50%", margin:"0 auto 4px", display:"flex", alignItems:"center", justifyContent:"center",
              background: theyConfirmed ? "#16a34a" : "var(--border)", transition:"background .3s" }}>
              {theyConfirmed
                ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                : <span style={{ width:"10px", height:"10px", borderRadius:"50%", background:"var(--muted)", display:"block" }} />}
            </div>
            <p style={{ fontSize:"10px", fontWeight:700, color: theyConfirmed ? "#16a34a" : "var(--muted)", margin:0 }}>{partnerName.split(" ")[0]}</p>
          </div>
        </div>

        {/* Items summary */}
        <div style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 14px", background:"var(--hover)", borderRadius:"12px", marginBottom:"20px" }}>
          <div style={{ textAlign:"center", flex:1, minWidth:0 }}>
            {swap.offered_item.images?.[0] && <img src={swap.offered_item.images[0]} style={{ width:"44px", height:"44px", borderRadius:"8px", objectFit:"cover" }} />}
            <p style={{ fontSize:"10px", color:"var(--muted)", margin:"3px 0 0", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{swap.offered_item.title}</p>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
          <div style={{ textAlign:"center", flex:1, minWidth:0 }}>
            {swap.wanted_item.images?.[0] && <img src={swap.wanted_item.images[0]} style={{ width:"44px", height:"44px", borderRadius:"8px", objectFit:"cover" }} />}
            <p style={{ fontSize:"10px", color:"var(--muted)", margin:"3px 0 0", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{swap.wanted_item.title}</p>
          </div>
        </div>

        {/* Rating — ALWAYS shown for both first and second confirmer */}
        <p style={{ fontSize:"12px", fontWeight:700, color:"var(--muted)", margin:"0 0 8px" }}>Rate {partnerName.split(" ")[0]}</p>
        <div style={{ display:"flex", gap:"6px", marginBottom:"14px" }}>
          {[1,2,3,4,5].map(s => (
            <button key={s} onClick={() => setRating(s)}
              style={{ background:"none", border:"none", cursor:"pointer", padding:"2px", opacity: s <= rating ? 1 : 0.3, transition:"opacity .15s, transform .1s" }}
              onMouseEnter={e=>(e.currentTarget.style.transform="scale(1.25)")}
              onMouseLeave={e=>(e.currentTarget.style.transform="scale(1)")}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="0.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </button>
          ))}
        </div>
        <textarea value={comment} onChange={e => setComment(e.target.value)} rows={2}
          placeholder={`How was the swap with ${partnerName.split(" ")[0]}?`}
          style={{ width:"100%", padding:"10px 14px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--bg)", color:"var(--text)", fontSize:"13px", resize:"none", outline:"none", boxSizing:"border-box", marginBottom:"14px" }} />

        {/* Info message */}
        {!iConfirmed && (
          <div style={{ display:"flex", gap:"8px", padding:"10px 14px", background:"#eff6ff", borderRadius:"12px", border:"1px solid #bfdbfe", marginBottom:"14px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,marginTop:"1px"}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p style={{ fontSize:"12px", color:"#1e40af", margin:0, lineHeight:1.5 }}>
              {theyConfirmed
                ? <><strong>{partnerName} already confirmed.</strong> Confirm your side + submit your rating to complete the swap instantly.</>
                : <>Your rating is saved immediately. The swap completes when <strong>both</strong> parties confirm.</>
              }
            </p>
          </div>
        )}

        {error && <p style={{ fontSize:"12px", color:"#ef4444", margin:"0 0 12px" }}>{error}</p>}

        <div style={{ display:"flex", gap:"10px" }}>
          <button onClick={onClose}
            style={{ flex:1, padding:"12px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            style={{ flex:2, padding:"12px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, cursor:saving?"not-allowed":"pointer", opacity:saving?.7:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
            {saving
              ? <><svg style={{animation:"spin .8s linear infinite"}} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".25"/><path d="M12 2a10 10 0 019.8 8"/></svg>Processing...</>
              : theyConfirmed
                ? <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Confirm & Complete Swap</>
                : <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>Confirm & Rate</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Leave Review Only Modal (for the partner who didn't click "Mark as Done") ──
function LeaveReviewModal({ swap, myId, onClose, onDone }: { swap: SwapRequest; myId: string; onClose:()=>void; onDone:()=>void }) {
  const { t } = useLanguage();
  const supabase = _supabase;
  const [rating,  setRating]  = useState(5);
  const [comment, setComment] = useState("");
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");
  const partner = swap.from_user.id === myId ? swap.to_user : swap.from_user;

  const handleSubmit = async () => {
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/swaps/review-only", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ swap_id: swap.id, rating, comment: comment.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to submit review");
      onDone();
    } catch (e: any) {
      setError(e.message ?? "Failed to submit review.");
    } finally { setSaving(false); }
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.7)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background:"var(--card)", borderRadius:"24px", border:"1px solid var(--border)", width:"100%", maxWidth:"420px", padding:"28px", boxShadow:"0 24px 64px rgba(0,0,0,.25)" }}>
        <h2 style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", margin:"0 0 4px" }}>Leave a Review</h2>
        <p style={{ fontSize:"13px", color:"var(--muted)", margin:"0 0 20px" }}>
          Rate your swap with <strong style={{ color:"var(--text)" }}>{partner.full_name || partner.username}</strong>
        </p>
        <p style={{ fontSize:"12px", fontWeight:700, color:"var(--muted)", margin:"0 0 8px" }}>Your rating</p>
        <div style={{ display:"flex", gap:"6px", marginBottom:"16px" }}>
          {[1,2,3,4,5].map(s => (
            <button key={s} onClick={() => setRating(s)}
              style={{ fontSize:"28px", background:"none", border:"none", cursor:"pointer", opacity: s <= rating ? 1 : 0.3, transition:"opacity .15s, transform .1s" }}
              onMouseEnter={e => (e.currentTarget.style.transform="scale(1.2)")}
              onMouseLeave={e => (e.currentTarget.style.transform="scale(1)")}><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></button>
          ))}
        </div>
        <p style={{ fontSize:"12px", fontWeight:700, color:"var(--muted)", margin:"0 0 8px" }}>Review (optional)</p>
        <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3}
          placeholder="How was the swap experience?"
          style={{ width:"100%", padding:"10px 14px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--bg)", color:"var(--text)", fontSize:"13px", resize:"none", outline:"none", boxSizing:"border-box", marginBottom:"16px" }} />
        {error && <p style={{ fontSize:"12px", color:"#ef4444", margin:"0 0 12px" }}>{error}</p>}
        <div style={{ display:"flex", gap:"10px" }}>
          <button onClick={onClose}
            style={{ flex:1, padding:"12px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            style={{ flex:2, padding:"12px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#f59e0b,#d97706)", color:"white", fontSize:"13px", fontWeight:800, cursor:saving?"not-allowed":"pointer", opacity:saving?.7:1 }}>
            {saving ? t("profile.completing") : t("profile.submitReview")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Swap Card ─────────────────────────────────────────────────────────────────
function SwapCard({ swap, myId, onMarkDone, onLeaveReview, isCompleted, hasReviewed }: {
  swap: SwapRequest; myId: string;
  onMarkDone:    (s: SwapRequest) => void;
  onLeaveReview: (s: SwapRequest) => void;
  isCompleted?:  boolean;
  hasReviewed?:  boolean;
}) {
  const isSender  = swap.from_user.id === myId;
  const partner   = isSender ? swap.to_user   : swap.from_user;
  const myItem    = isSender ? swap.offered_item : swap.wanted_item;
  const theirItem = isSender ? swap.wanted_item  : swap.offered_item;
  const partnerInitials = (partner.full_name || partner.username || "?").split(" ").map((n:string) => n[0]).join("").toUpperCase().slice(0,2);

  // Use isCompleted prop to override DB status (DB may still say "accepted" due to constraint)
  const effectiveStatus = isCompleted ? "completed" : swap.status;

  const STATUS_DISPLAY: Record<string, { bg:string; color:string; dot:string; label:string }> = {
    pending:   { bg:"#fffbeb", color:"#b45309", dot:"#f59e0b", label:"Pending"     },
    accepted:  { bg:"#eff6ff", color:"#1d4ed8", dot:"#3b82f6", label:"In Progress" },
    declined:  { bg:"#fff1f2", color:"#be123c", dot:"#ef4444", label:"Declined"    },
    completed: { bg:"#f0fdf4", color:"#15803d", dot:"#22c55e", label:"✓ Completed" },
  };
  const sd = STATUS_DISPLAY[effectiveStatus] ?? STATUS_DISPLAY.pending;

  return (
    <div style={{
      background:"var(--card)", borderRadius:"16px", overflow:"hidden",
      border: effectiveStatus === "accepted"
        ? "1.5px solid #3b82f6"
        : effectiveStatus === "completed"
        ? "1.5px solid #bbf7d0"
        : "1px solid var(--border)",
    }}>
      {/* Progress bar top — blue for in-progress */}
      {effectiveStatus === "accepted" && (
        <div style={{ height:"3px", background:"linear-gradient(90deg,#3b82f6,#60a5fa)", width:"100%" }} />
      )}
      {effectiveStatus === "completed" && (
        <div style={{ height:"3px", background:"linear-gradient(90deg,#16a34a,#22c55e)", width:"100%" }} />
      )}

      <div style={{ padding:"16px 18px", display:"flex", flexDirection:"column", gap:"12px" }}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
            <div style={{ width:"36px", height:"36px", borderRadius:"50%", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"13px", fontWeight:900, color:"white", flexShrink:0 }}>
              {partnerInitials}
            </div>
            <div>
              <p style={{ margin:0, fontSize:"13px", fontWeight:800, color:"var(--text)" }}>
                {partner.full_name || partner.username}
              </p>
              <p style={{ margin:0, fontSize:"11px", color:"var(--muted)" }}>{timeAgo(swap.created_at)}</p>
            </div>
          </div>
          <span style={{
            display:"inline-flex", alignItems:"center", gap:"5px",
            padding:"4px 10px", borderRadius:"100px", fontSize:"11px", fontWeight:700,
            background:sd.bg, color:sd.color,
          }}>
            <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:sd.dot, flexShrink:0 }} />
            {sd.label}
          </span>
        </div>

        {/* Items — clickable links to item pages */}
        <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
          <Link href={`/items/${myItem.id}`} style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:"var(--hover)", borderRadius:"10px", padding:"8px 10px", display:"flex", gap:"8px", alignItems:"center", border:"1.5px solid transparent", transition:"border-color .15s" }}
              onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor="#16a34a"}
              onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor="transparent"}>
              {myItem.images?.[0]
                ? <img src={myItem.images[0]} style={{ width:"36px", height:"36px", borderRadius:"6px", objectFit:"cover", flexShrink:0 }} />
                : <div style={{ width:"36px", height:"36px", borderRadius:"6px", background:"linear-gradient(135deg,#16a34a,#166534)", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg></div>}
              <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{myItem.title}</p>
            </div>
          </Link>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>
          <Link href={`/items/${theirItem.id}`} style={{ flex:1, textDecoration:"none" }}>
            <div style={{ background:"var(--hover)", borderRadius:"10px", padding:"8px 10px", display:"flex", gap:"8px", alignItems:"center", border:"1.5px solid transparent", transition:"border-color .15s" }}
              onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor="#3b82f6"}
              onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor="transparent"}>
              {theirItem.images?.[0]
                ? <img src={theirItem.images[0]} style={{ width:"36px", height:"36px", borderRadius:"6px", objectFit:"cover", flexShrink:0 }} />
                : <div style={{ width:"36px", height:"36px", borderRadius:"6px", background:"#eff6ff", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg></div>}
              <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{theirItem.title}</p>
            </div>
          </Link>
        </div>

        {/* ── Escrow action buttons ── */}

        {/* ACCEPTED — neither confirmed yet */}
        {effectiveStatus === "accepted" && !isCompleted && (() => {
          const iConfirmed    = isSender ? swap.confirmed_from : swap.confirmed_to;
          const theyConfirmed = isSender ? swap.confirmed_to  : swap.confirmed_from;
          return (
            <>
              {/* Neither confirmed */}
              {!iConfirmed && !theyConfirmed && (
                <button onClick={() => onMarkDone(swap)}
                  style={{ width:"100%", padding:"10px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"7px" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
                  Confirm My Side
                </button>
              )}

              {/* I confirmed, waiting for partner */}
              {iConfirmed && !theyConfirmed && (
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"10px 14px", background:"#fffbeb", borderRadius:"12px", border:"1px solid #fde68a", marginBottom:"8px" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"#92400e" }}>
                      You confirmed — waiting for {partner.full_name || partner.username} to confirm
                    </p>
                  </div>
                  {/* Escrow mini-bar */}
                  <div style={{ display:"flex", gap:"6px", alignItems:"center", padding:"6px 12px", background:"var(--hover)", borderRadius:"10px" }}>
                    <div style={{ width:"18px", height:"18px", borderRadius:"50%", background:"#16a34a", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    </div>
                    <div style={{ flex:1, height:"3px", background:"var(--border)", borderRadius:"100px" }}>
                      <div style={{ width:"50%", height:"100%", background:"linear-gradient(90deg,#16a34a,#22c55e)", borderRadius:"100px" }} />
                    </div>
                    <div style={{ width:"18px", height:"18px", borderRadius:"50%", background:"var(--border)", flexShrink:0 }} />
                    <p style={{ fontSize:"10px", color:"var(--muted)", margin:0, fontWeight:600 }}>1 / 2 confirmed</p>
                  </div>
                </div>
              )}

              {/* Partner confirmed, I haven't — prompt me to confirm & rate */}
              {!iConfirmed && theyConfirmed && (
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"10px 14px", background:"#eff6ff", borderRadius:"12px", border:"1px solid #bfdbfe", marginBottom:"8px" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><polyline points="20 6 9 17 4 12"/></svg>
                    <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"#1e40af" }}>
                      {partner.full_name || partner.username} confirmed — confirm your side to complete!
                    </p>
                  </div>
                  <button onClick={() => onMarkDone(swap)}
                    style={{ width:"100%", padding:"10px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"7px" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Confirm & Rate to Complete
                  </button>
                </div>
              )}
            </>
          );
        })()}

        {/* Completed but this user hasn't reviewed yet */}
        {isCompleted && !hasReviewed && (
          <div style={{ display:"flex", gap:"10px" }}>
            <div style={{ flex:1, display:"flex", alignItems:"center", gap:"8px", padding:"10px 14px", background:"#f0fdf4", borderRadius:"12px", border:"1px solid #bbf7d0" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:"#16a34a"}}><polyline points="20 6 9 17 4 12"/></svg>
              <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"#15803d" }}>Swap completed!</p>
            </div>
            <button onClick={() => onLeaveReview(swap)}
              style={{ padding:"10px 16px", borderRadius:"12px", border:"1.5px solid #f59e0b", background:"#fffbeb", color:"#b45309", fontSize:"13px", fontWeight:800, cursor:"pointer", whiteSpace:"nowrap" }}>
              Leave Review
            </button>
          </div>
        )}

        {/* Completed and reviewed */}
        {isCompleted && hasReviewed && (
          <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"10px 14px", background:"#f0fdf4", borderRadius:"12px", border:"1px solid #bbf7d0" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"#15803d" }}>Swap done · Review submitted</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Donations Tab with Active / Fulfilled sub-tabs ───────────────────────────
function DonationsTab({ donations, setDonations, supabase }: {
  donations: any[];
  setDonations: React.Dispatch<React.SetStateAction<any[]>>;
  supabase: any;
}) {
  const [subTab, setSubTab] = useState<"active"|"fulfilled">("active");

  const activeCamps    = donations.filter(d => d.status === "active");
  const fulfilledCamps = donations.filter(d => d.status !== "active");

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this campaign? This cannot be undone.")) return;
    const res = await fetch(`/api/donations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDonations(prev => prev.filter(d => d.id !== id));
    } else {
      alert("Failed to delete. Please try again.");
    }
  };

  const handleFulfill = async (id: string) => {
    if (!confirm("Mark this campaign as fulfilled?")) return;
    const res = await fetch(`/api/donations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "fulfilled" }),
    });
    if (res.ok) {
      setDonations(prev => prev.map(d => d.id === id ? { ...d, status: "fulfilled" } : d));
    } else {
      alert("Failed to update. Please try again.");
    }
  };

  const handleReactivate = async (id: string) => {
    const res = await fetch(`/api/donations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (res.ok) {
      setDonations(prev => prev.map(d => d.id === id ? { ...d, status: "active" } : d));
    }
  };

  const statusCfg: Record<string, {bg:string; color:string; label:string}> = {
    active:    { bg:"#f0fdf4", color:"#15803d", label:"Active"    },
    fulfilled: { bg:"#f3f4f6", color:"#6b7280", label:"Fulfilled" },
    cancelled: { bg:"#fff1f2", color:"#be123c", label:"Cancelled" },
  };

  const displayed = subTab === "active" ? activeCamps : fulfilledCamps;

  return (
    <>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"16px" }}>
        <h2 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:0 }}>
          My Campaigns
          <span style={{ fontWeight:600, color:"var(--muted)", fontSize:"13px", marginLeft:"6px" }}>({donations.length})</span>
        </h2>
        <Link href="/donations/new"
          style={{ padding:"9px 18px", borderRadius:"12px", background:"#16a34a", color:"white", fontSize:"12px", fontWeight:700, textDecoration:"none" }}>
          + New Campaign
        </Link>
      </div>

      {/* Sub-tabs */}
      <div style={{ display:"flex", gap:"4px", background:"var(--hover)", padding:"4px", borderRadius:"12px", marginBottom:"20px", width:"fit-content" }}>
        {(["active", "fulfilled"] as const).map(t => (
          <button key={t} onClick={() => setSubTab(t)}
            style={{ padding:"7px 16px", borderRadius:"9px", border:"none", cursor:"pointer", fontSize:"12px", fontWeight:700,
              background: subTab === t ? "var(--card)" : "transparent",
              color: subTab === t ? "var(--text)" : "var(--muted)",
              boxShadow: subTab === t ? "0 1px 4px rgba(0,0,0,.08)" : "none",
              transition:"all .15s" }}>
            {t === "active" ? `Active (${activeCamps.length})` : `Fulfilled (${fulfilledCamps.length})`}
          </button>
        ))}
      </div>

      {displayed.length === 0 ? (
        <div style={{ textAlign:"center", padding:"60px 20px", background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)" }}>
          <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px", opacity:.25 }}><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
          <h3 style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", marginBottom:"8px" }}>
            {subTab === "active" ? "No active campaigns" : "No fulfilled campaigns"}
          </h3>
          {subTab === "active" && (
            <Link href="/donations/new"
              style={{ padding:"12px 24px", borderRadius:"14px", background:"#16a34a", color:"white", fontSize:"13px", fontWeight:700, textDecoration:"none", display:"inline-block" }}>
              Create Campaign
            </Link>
          )}
        </div>
      ) : (
        <div className="pf-listings-grid">
          {displayed.map(camp => {
            const coverImg = camp.images?.[0] ?? camp.image_url;
            const sc = statusCfg[camp.status] ?? statusCfg.active;
            return (
              <div key={camp.id} style={{ background:"var(--card)", borderRadius:"16px", border:"1px solid var(--border)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
                <Link href={`/donations/${camp.id}`} style={{ textDecoration:"none", display:"block" }}>
                  <div style={{ height:"150px", background:"var(--skeleton)", position:"relative", overflow:"hidden" }}>
                    {coverImg
                      ? <img src={coverImg} alt={camp.title} className="pf-card-img"
                          style={{ width:"100%", height:"100%", objectFit:"cover", transition:"transform .35s", display:"block" }} />
                      : <div style={{ height:"100%", display:"flex", alignItems:"center", justifyContent:"center", opacity:.15 }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>}
                    <span style={{ position:"absolute", top:"8px", left:"8px", padding:"3px 8px", borderRadius:"100px", fontSize:"10px", fontWeight:700, background:sc.bg, color:sc.color }}>{sc.label}</span>
                  </div>
                  <div style={{ padding:"10px 12px" }}>
                    <p style={{ fontSize:"9px", fontWeight:800, color:"#16a34a", textTransform:"uppercase", letterSpacing:".6px", margin:"0 0 3px" }}>{camp.category}</p>
                    <h3 style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", margin:"0 0 4px", lineHeight:1.35, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{camp.title}</h3>
                    <p style={{ margin:0, fontSize:"10px", color:"var(--muted)" }}>{camp.items?.length ?? 0} items needed</p>
                  </div>
                </Link>
                <div style={{ padding:"0 10px 10px", display:"flex", gap:"6px", flexWrap:"wrap" }}>
                  <Link href={`/donations/${camp.id}`}
                    style={{ flex:1, textAlign:"center", padding:"6px", borderRadius:"8px", fontSize:"11px", fontWeight:700, background:"var(--hover)", color:"var(--text)", textDecoration:"none" }}>
                    View
                  </Link>
                  {camp.status === "active" && (
                    <button onClick={() => handleFulfill(camp.id)}
                      style={{ padding:"6px 8px", borderRadius:"8px", fontSize:"11px", fontWeight:700, background:"#f0fdf4", color:"#15803d", border:"1px solid #bbf7d0", cursor:"pointer" }}>
                      Fulfill
                    </button>
                  )}
                  {camp.status !== "active" && (
                    <button onClick={() => handleReactivate(camp.id)}
                      style={{ padding:"6px 8px", borderRadius:"8px", fontSize:"11px", fontWeight:700, background:"#eff6ff", color:"#1d4ed8", border:"1px solid #bfdbfe", cursor:"pointer" }}>
                      Reactivate
                    </button>
                  )}
                  <button onClick={() => handleDelete(camp.id)}
                    style={{ padding:"6px 10px", borderRadius:"8px", fontSize:"11px", fontWeight:700, background:"#fff1f2", color:"#dc2626", border:"none", cursor:"pointer" }}>
                    🗑
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}


// ── Security Tab Component ─────────────────────────────────────────────────
function SecurityTab() {
  const [status, setStatus]   = useState<"idle"|"sending"|"sent"|"error">("idle");
  const [errMsg, setErrMsg]   = useState("");
  // Use context user — no network call, multi-tab safe
  const { user: ctxUser } = useUserContext();

  const handleResetPassword = async () => {
    setStatus("sending");
    setErrMsg("");
    const email = ctxUser?.email;
    if (!email) { setErrMsg("Could not find your email address."); setStatus("error"); return; }
    const { error } = await _supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    if (error) {
      setErrMsg(error.message ?? "Failed to send reset email.");
      setStatus("error");
    } else {
      setStatus("sent");
    }
  };

  return (
    <div style={{ maxWidth:"520px" }}>
      <h2 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 6px" }}>🔐 Security Settings</h2>
      <p style={{ fontSize:"13px", color:"var(--muted)", margin:"0 0 28px", lineHeight:1.6 }}>Manage your account password and security preferences.</p>

      {/* Change Password Card */}
      <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"16px", padding:"22px", marginBottom:"16px" }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:"14px" }}>
          <div style={{ width:"42px", height:"42px", borderRadius:"12px", background:"rgba(22,163,74,.1)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
          </div>
          <div style={{ flex:1 }}>
            <p style={{ fontSize:"14px", fontWeight:800, color:"var(--text)", margin:"0 0 4px" }}>Change Password</p>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 16px", lineHeight:1.6 }}>
              We'll send a secure reset link to your registered email address. The link expires in 1 hour.
            </p>

            {status === "sent" ? (
              <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"10px 14px", borderRadius:"10px", background:"#f0fdf4", border:"1px solid #bbf7d0", fontSize:"13px", color:"#15803d", fontWeight:700 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Reset link sent! Check your inbox.
              </div>
            ) : (
              <>
                {status === "error" && (
                  <div style={{ marginBottom:"12px", padding:"10px 14px", borderRadius:"10px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                    {errMsg}
                  </div>
                )}
                <button onClick={handleResetPassword} disabled={status === "sending"}
                  style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"10px 20px", borderRadius:"10px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:700, cursor:status==="sending"?"not-allowed":"pointer", opacity:status==="sending"?0.7:1 }}>
                  {status === "sending" ? (
                    <><svg style={{animation:"spin .8s linear infinite"}} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>Sending…</>
                  ) : (
                    <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>Send Reset Link →</>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Info card */}
      <div style={{ display:"flex", gap:"10px", alignItems:"flex-start", padding:"14px 16px", background:"var(--hover)", border:"1px solid var(--border)", borderRadius:"12px" }}>
        <svg width="15" height="15" style={{ flexShrink:0, marginTop:"2px", color:"var(--muted)" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <p style={{ fontSize:"12px", color:"var(--muted)", margin:0, lineHeight:1.65 }}>
          For your security, we use Supabase's encrypted reset flow — your current password is never transmitted or stored in plain text. All sessions are invalidated after a password change.
        </p>
      </div>
    </div>
  );
}

function ProfileContent() {
  const { t } = useLanguage();
  const supabase = _supabase;
  const router       = useRouter();
  const searchParams = useSearchParams();
  const activeTab    = searchParams.get("tab") ?? "listings";

  // ── Use the global UserContext for auth — it reads localStorage instantly,
  //    never acquires a lock, and is fully multi-tab safe.
  const { user: ctxUser, authState } = useUserContext();

  const [authUser,    setAuthUser]    = useState<any>(null);
  const [profile,     setProfile]     = useState<UserProfile|null>(null);
  const [items,       setItems]       = useState<Item[]>([]);
  const [swaps,       setSwaps]       = useState<SwapRequest[]>([]);
  const [reviews,     setReviews]     = useState<any[]>([]);
  const [donations,   setDonations]   = useState<any[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [editMode,      setEditMode]      = useState(false);
  const [editForm,      setEditForm]      = useState({ full_name:"", bio:"", location:"" });
  const [saving,        setSaving]        = useState(false);
  const [reviewSwap,    setReviewSwap]    = useState<SwapRequest|null>(null);
  const [leaveReview,   setLeaveReview]   = useState<SwapRequest|null>(null);
  const [reviewedIds,   setReviewedIds]   = useState<Set<string>>(new Set());
  const [completedIds,  setCompletedIds]  = useState<Set<string>>(new Set());
  const hasInitRef   = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropFile,        setCropFile]        = useState<File | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    // Wait while context resolves (reads localStorage — nearly instant, <5 ms)
    if (authState === "checking") return;
    // Confirmed logged out → redirect. When authState is "in", user is guaranteed
    // to be set in the same React render batch, so no null check needed.
    if (authState === "out") { router.push("/login"); return; }
    // Already started loading — don't re-run (guards against Strict Mode double-invoke)
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    let active = true;
    const load = async () => {
      try {
        // Use the user from context — no network call, no lock, multi-tab safe
        const user = ctxUser;
        setAuthUser(user);

        const [profRes, itemsRes, swapRes, reviewRes] = await Promise.all([
          supabase.from("users").select("*").eq("id", user.id).single(),
          supabase.from("items").select("*").eq("owner_id", user.id).order("created_at",{ ascending:false }),
          supabase
            .from("swap_requests")
            .select(`id, status, created_at, confirmed_from, confirmed_to,
              offered_item:items!offered_item_id(id, title, images),
              wanted_item:items!wanted_item_id(id, title, images),
              from_user:users!from_user_id(id, full_name, username),
              to_user:users!to_user_id(id, full_name, username)`)
            .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
            .in("status", ["accepted","pending","completed"])
            .order("created_at", { ascending:false }),
          supabase
            .from("reviews")
            .select("*, reviewer:users!reviewer_id(full_name, username)")
            .eq("reviewee_id", user.id)
            .order("created_at", { ascending:false }),
        ]);

        if (!active) return;
        const prof = profRes.data;
        setProfile(prof);
        setEditForm({ full_name:prof?.full_name??"", bio:prof?.bio??"", location:prof?.location??"" });
        setItems(itemsRes.data ?? []);
        setSwaps((swapRes.data ?? []) as any);
        setReviews(reviewRes.data ?? []);

        const { data: donationData } = await supabase
          .from("donation_campaigns")
          .select("id, title, status, category, urgency, images, image_url, created_at, items")
          .eq("owner_id", user.id)
          .order("created_at", { ascending: false });
        if (active) setDonations(donationData ?? []);
      } catch (err) {
        console.error("Profile load error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  // Re-run only when auth state resolves or the user ID changes
  }, [authState, ctxUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Open file picker → show crop modal
  const handleFileSelect = (file: File) => { setCropFile(file); };

  // Called by AvatarCropModal with the cropped Blob
  const handleCropSave = async (blob: Blob) => {
    setAvatarUploading(true);
    try {
      const form = new FormData();
      form.append("file", blob, "avatar.jpg");
      const res  = await fetch("/api/users/avatar", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data.avatar_url) {
        setProfile((p: any) => ({ ...p, avatar_url: data.avatar_url }));
        setCropFile(null);
      } else {
        alert(data.error ?? "Upload failed. Please try again.");
      }
    } catch { alert("Upload failed. Please try again."); }
    finally   { setAvatarUploading(false); }
  };

  // Delete avatar
  const handleDeleteAvatar = async () => {
    if (!confirm("Remove your profile photo?")) return;
    setAvatarUploading(true);
    try {
      const res  = await fetch("/api/users/avatar", { method: "DELETE" });
      const data = await res.json();
      if (res.ok) setProfile((p: any) => ({ ...p, avatar_url: null }));
      else alert(data.error ?? "Delete failed.");
    } catch { alert("Delete failed."); }
    finally   { setAvatarUploading(false); }
  };

  const handleSave = async () => {
    if (!authUser) return;
    setSaving(true);
    await supabase.from("users").update({ full_name:editForm.full_name, bio:editForm.bio, location:editForm.location }).eq("id", authUser.id);
    setProfile((p:any) => ({ ...p, ...editForm }));
    setSaving(false); setEditMode(false);
  };

  const handleDelete = async (id:string) => {
    if (!confirm("Delete this listing?")) return;
    await supabase.from("items").delete().eq("id", id);
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const handleUpdateStatus = async (itemId:string, newStatus:string) => {
    await supabase.from("items").update({ status:newStatus }).eq("id", itemId);
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, status:newStatus } : i));
  };

  const handleReviewDone = async (status: "waiting" | "completed") => {
    const completedSwapId = reviewSwap?.id;
    setReviewSwap(null);

    if (status === "completed" && completedSwapId) {
      setCompletedIds(prev => new Set([...prev, completedSwapId]));
      setReviewedIds(prev => new Set([...prev, completedSwapId]));
    }

    // Refresh swap data to get updated confirmed_from/confirmed_to flags
    const user = authUser;
    if (!user) return;
    const { data:swapData } = await supabase
      .from("swap_requests")
      .select(`id, status, created_at, confirmed_from, confirmed_to,
        offered_item:items!offered_item_id(id, title, images),
        wanted_item:items!wanted_item_id(id, title, images),
        from_user:users!from_user_id(id, full_name, username),
        to_user:users!to_user_id(id, full_name, username)`)
      .or(`from_user_id.eq.${user.id},to_user_id.eq.${user.id}`)
      .in("status", ["accepted","pending","completed"])
      .order("created_at", { ascending:false });
    setSwaps((swapData ?? []) as any);
    if (status === "completed") {
      const { data:userItems } = await supabase.from("items").select("*").eq("owner_id", user.id).order("created_at",{ ascending:false });
      setItems(userItems ?? []);
      const { data:reviewData } = await supabase
        .from("reviews").select("*, reviewer:users!reviewer_id(full_name, username)")
        .eq("reviewee_id", user.id).order("created_at", { ascending:false });
      setReviews(reviewData ?? []);
      const { data:prof } = await supabase.from("users").select("*").eq("id", user.id).single();
      setProfile(prof);
    }
  };

  // "Leave Review" — only adds review, does NOT mark swap done again
  const handleLeaveReviewDone = async () => {
    const swapId = leaveReview?.id;
    setLeaveReview(null);
    if (swapId) {
      setReviewedIds(prev => new Set([...prev, swapId]));
    }
    // Refresh reviews — use already-stored authUser, no network auth call needed
    const user = authUser;
    if (!user) return;
    const { data:reviewData } = await supabase
      .from("reviews").select("*, reviewer:users!reviewer_id(full_name, username)")
      .eq("reviewee_id", user.id).order("created_at", { ascending:false });
    setReviews(reviewData ?? []);
    const { data:prof } = await supabase.from("users").select("*").eq("id", user.id).single();
    setProfile(prof);
  };

  const availableCount = items.filter(i=>i.status==="available").length;
  const completedSwaps = swaps.filter(s=>s.status==="completed").length;
  const name           = profile?.full_name ?? authUser?.email?.split("@")[0] ?? "User";
  const initials       = name.split(" ").map((n:string)=>n[0]).join("").toUpperCase().slice(0,2);

  if (loading) return <EcoSwapLoading />;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      {/* Cover — reduced height */}
      <div style={{ height:"130px", background:"linear-gradient(135deg,#052e1a 0%,#166534 55%,#22c55e 100%)", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-40px", right:"-40px", width:"160px", height:"160px", borderRadius:"50%", background:"rgba(255,255,255,.05)" }} />
        {/* Centered title */}
        <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
          <span style={{ fontSize:"12px", fontWeight:900, color:"rgba(255,255,255,.75)", letterSpacing:"2px", textTransform:"uppercase" }}>
            My Profile
          </span>
        </div>
        {/* Browse button removed — Edit moved to avatar row */}
      </div>

      <div style={{ maxWidth:"960px", margin:"0 auto", padding:"0 20px 60px" }}>

        {/* Avatar + name */}
        <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", flexWrap:"wrap", gap:"12px", marginBottom:"20px" }}>
          <div style={{ display:"flex", alignItems:"flex-end", gap:"16px" }}>
            <div style={{ position:"relative", marginTop:"-43px", flexShrink:0 }}>
              <AvatarImage
                src={profile?.avatar_url}
                name={name}
                size={86}
                style={{ border:"4px solid var(--bg)", opacity: avatarUploading ? 0.6 : 1, transition:"opacity .2s" }}
                onClick={editMode ? () => fileInputRef.current?.click() : undefined}
              />

              {/* Edit mode: camera button + delete button */}
              {editMode && (
                <>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    title="Change photo"
                    style={{ position:"absolute", bottom:"-2px", right:"-2px", width:"28px", height:"28px", borderRadius:"50%", border:"2.5px solid var(--bg)", background:"#16a34a", color:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 8px rgba(0,0,0,.25)", transition:"background .15s" }}
                    onMouseEnter={e=>(e.currentTarget.style.background="#166534")}
                    onMouseLeave={e=>(e.currentTarget.style.background="#16a34a")}
                  >
                    {avatarUploading
                      ? <svg style={{animation:"spin .8s linear infinite"}} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".25"/><path d="M12 2a10 10 0 019.8 8"/></svg>
                      : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    }
                  </button>
                  {profile?.avatar_url && (
                    <button
                      onClick={handleDeleteAvatar}
                      title="Remove photo"
                      style={{ position:"absolute", top:"-2px", right:"-2px", width:"22px", height:"22px", borderRadius:"50%", border:"2px solid var(--bg)", background:"#dc2626", color:"white", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 6px rgba(0,0,0,.25)" }}
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  )}
                </>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); e.target.value = ""; }}
              />
            </div>
            {cropFile && (
              <AvatarCropModal
                file={cropFile}
                uploading={avatarUploading}
                onSave={handleCropSave}
                onCancel={() => setCropFile(null)}
              />
            )}

            <div style={{ paddingBottom:"4px" }}>
              {editMode
                ? <input value={editForm.full_name} onChange={e=>setEditForm(f=>({...f,full_name:e.target.value}))} style={{ fontSize:"20px", fontWeight:900, color:"var(--text)", background:"var(--card)", border:"1.5px solid var(--border)", borderRadius:"10px", padding:"4px 10px", outline:"none", width:"200px" }} />
                : <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                    <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:0 }}>{name}</h1>
                    {profile?.is_verified && <span style={{ padding:"2px 8px", background:"#f0fdf4", color:"#15803d", borderRadius:"100px", fontSize:"11px", fontWeight:700, border:"1px solid #bbf7d0" }}>✓ Verified</span>}
                  </div>
              }
              <p style={{ fontSize:"12px", color:"var(--muted)", margin:"3px 0 0" }}>@{profile?.username??"user"} · Joined {profile?.created_at?joinedMonth(profile.created_at):""}</p>
              {profile?.location && !editMode && <p style={{ fontSize:"12px", color:"var(--muted)", margin:"2px 0 0" }}>{profile.location}</p>}
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 16px", background:"var(--card)", border:"1px solid var(--border)", borderRadius:"100px" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <span style={{ fontSize:"20px", fontWeight:900, color:"var(--text)" }}>{profile?.rating?.toFixed(1)??"0.0"}</span>
              <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:600 }}>rating</span>
            </div>
            <button onClick={()=>setEditMode(e=>!e)}
              style={{ display:"inline-flex", alignItems:"center", gap:"6px", padding:"9px 18px", borderRadius:"100px", border:`1.5px solid ${editMode?"#fca5a5":"var(--border)"}`, background:editMode?"#fff1f2":"var(--card)", color:editMode?"#dc2626":"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer", transition:"all .15s" }}>
              {editMode
                ? <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Cancel</>
                : <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit Profile</>
              }
            </button>
          </div>
        </div>

        {/* Edit form */}
        {editMode && (
          <div style={{ background:"var(--card)", borderRadius:"16px", border:"1px solid var(--border)", padding:"20px", marginBottom:"20px", display:"flex", flexDirection:"column", gap:"14px" }}>
            <h3 style={{ fontSize:"14px", fontWeight:800, color:"var(--text)", margin:0 }}>✏️ Edit Profile</h3>
            <div>
              <label style={{ fontSize:"11px", fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".6px", display:"block", marginBottom:"6px" }}>Bio</label>
              <textarea value={editForm.bio} onChange={e=>setEditForm(f=>({...f,bio:e.target.value}))} rows={3} placeholder="Tell swappers about yourself…"
                style={{ width:"100%", padding:"10px 14px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--bg)", color:"var(--text)", fontSize:"13px", resize:"none", outline:"none", boxSizing:"border-box" }} />
            </div>
            <div>
              <label style={{ fontSize:"11px", fontWeight:700, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".6px", display:"block", marginBottom:"6px" }}>Location</label>
              <input value={editForm.location} onChange={e=>setEditForm(f=>({...f,location:e.target.value}))} placeholder="e.g. Pune, Maharashtra"
                style={{ width:"100%", padding:"10px 14px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--bg)", color:"var(--text)", fontSize:"13px", outline:"none", boxSizing:"border-box" }} />
            </div>
            <button onClick={handleSave} disabled={saving}
              style={{ alignSelf:"flex-start", padding:"10px 24px", borderRadius:"12px", border:"none", background:"#16a34a", color:"white", fontSize:"13px", fontWeight:700, cursor:"pointer", opacity:saving?.7:1 }}>
              {saving?t("profile.completing"):"Save Changes"}
            </button>
          </div>
        )}

        {!editMode && profile?.bio && (
          <div style={{ background:"var(--card)", borderRadius:"14px", border:"1px solid var(--border)", padding:"14px 18px", marginBottom:"20px" }}>
            <p style={{ fontSize:"14px", color:"var(--text)", lineHeight:1.6, margin:0 }}>{profile.bio}</p>
          </div>
        )}

        {/* Stats */}
        <div className="pf-stats">
          {[
            { value:items.length,     label:"Total Listed", svg:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> },
            { value:availableCount,   label:"Available",    svg:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> },
            { value:completedSwaps,   label:"Swaps Done",   svg:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg> },
            { value:donations.length, label:"Campaigns",    svg:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg> },
          ].map((s,i) => (
            <div key={i} style={{ background:"var(--card)", borderRadius:"14px", padding:"16px", border:"1px solid var(--border)", textAlign:"center" }}>
              <div style={{ display:"flex", justifyContent:"center", marginBottom:"6px" }}>{s.svg}</div>
              <div style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:"11px", color:"var(--muted)", marginTop:"4px", fontWeight:600 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs — horizontal scroll on mobile */}
        <div className="pf-tabs-strip">
          {[
            { key:"listings",  label:t("profile.listings"),  count:items.length     },
            { key:"swaps",     label:t("profile.swaps"),      count:swaps.length     },
            { key:"reviews",   label:t("profile.reviews"),    count:reviews.length   },
            { key:"donations", label:t("profile.campaigns"),  count:donations.length },
            { key:"security",  label:"🔐 Security",            count:0                },
          ].map(tab => (
            <Link key={tab.key} href={`/profile?tab=${tab.key}`} className={`pf-tab-btn${activeTab===tab.key?" pf-tab-active":""}`}>
              {tab.label}
              {tab.count > 0 && <span className={`pf-tab-count${activeTab===tab.key?" pf-tab-count-active":""}`}>{tab.count}</span>}
            </Link>
          ))}
        </div>

        {/* ── LISTINGS ── */}
        {activeTab==="listings" && (
          <>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"16px" }}>
              <h2 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:0 }}>My Listings <span style={{ fontWeight:600, color:"var(--muted)", fontSize:"13px" }}>({items.length})</span></h2>
              <Link href="/items/add" style={{ padding:"9px 18px", borderRadius:"12px", background:"#16a34a", color:"white", fontSize:"12px", fontWeight:700, textDecoration:"none" }}>+ List Item</Link>
            </div>
            {items.length===0
              ? <div style={{ textAlign:"center", padding:"60px 20px", background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)" }}>
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px", opacity:.25 }}><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>
                  <h3 style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", marginBottom:"8px" }}>No listings yet</h3>
                  <Link href="/items/add" style={{ padding:"12px 24px", borderRadius:"14px", background:"#16a34a", color:"white", fontSize:"13px", fontWeight:700, textDecoration:"none" }}>List Your First Item</Link>
                </div>
              : <div className="pf-listings-grid">
                  {items.map(item => {
                    const s = STATUS_CFG[item.status] ?? STATUS_CFG.available;
                    return (
                      <div key={item.id} style={{ background:"var(--card)", borderRadius:"16px", border:"1px solid var(--border)", overflow:"hidden", display:"flex", flexDirection:"column" }}>
                        <Link href={`/items/${item.id}`} style={{ textDecoration:"none", display:"block" }}>
                          <div style={{ height:"150px", background:"var(--skeleton)", position:"relative", overflow:"hidden" }}>
                            {item.images?.[0]
                              ? <img src={item.images[0]} alt={item.title} className="pf-card-img" style={{ width:"100%", height:"100%", objectFit:"cover", transition:"transform .35s ease", display:"block" }} />
                              : <div style={{ height:"100%", display:"flex", alignItems:"center", justifyContent:"center", opacity:.15 }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>}
                            <span style={{ position:"absolute", top:"8px", left:"8px", padding:"3px 8px", borderRadius:"100px", fontSize:"10px", fontWeight:700, background:s.bg, color:s.color }}>{s.label}</span>
                            {item.urgency==="high" && <span style={{ position:"absolute", top:"8px", right:"8px", padding:"3px 8px", borderRadius:"100px", fontSize:"10px", fontWeight:700, background:"#fff1f2", color:"#be123c" }}>URGENT</span>}
                          </div>
                          <div style={{ padding:"10px 12px" }}>
                            <p style={{ fontSize:"9px", fontWeight:800, color:"#16a34a", textTransform:"uppercase", letterSpacing:".6px", margin:"0 0 3px" }}>{item.category}</p>
                            <h3 style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", margin:"0 0 6px", lineHeight:1.35, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{item.title}</h3>
                            <div style={{ display:"flex", gap:"10px" }}>
                              <span style={{ fontSize:"10px", color:"var(--muted)" }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"2px"}}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>{item.views??0}</span>
                              <span style={{ fontSize:"10px", color:"var(--muted)" }}>❤️ {item.interested??0}</span>
                            </div>
                          </div>
                        </Link>
                        {/* Status change + delete row */}
                        <div style={{ padding:"0 10px 10px", display:"flex", gap:"6px", flexWrap:"wrap" }}>
                          <select value={item.status} onChange={e=>handleUpdateStatus(item.id, e.target.value)}
                            style={{ flex:1, padding:"6px 8px", borderRadius:"8px", border:"1px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"11px", fontWeight:700, cursor:"pointer", outline:"none" }}>
                            <option value="available">Available</option>
                            <option value="wanted">Wanted</option>
                            <option value="traded">🔴 Traded</option>
                          </select>
                          <button onClick={()=>handleDelete(item.id)} style={{ padding:"6px 10px", borderRadius:"8px", fontSize:"11px", fontWeight:700, background:"#fff1f2", color:"#dc2626", border:"none", cursor:"pointer" }}>🗑</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
            }
          </>
        )}

        {/* ── SWAPS ── */}
        {activeTab==="swaps" && (
          <>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"16px" }}>
              <h2 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:0 }}>
                My Swaps <span style={{ fontWeight:600, color:"var(--muted)", fontSize:"13px" }}>({swaps.length})</span>
              </h2>
            </div>
            {swaps.length === 0
              ? <div style={{ textAlign:"center", padding:"60px 20px", background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)" }}>
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px", opacity:.25 }}><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg></div>
                  <h3 style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", marginBottom:"8px" }}>No swaps yet</h3>
                  <p style={{ fontSize:"13px", color:"var(--muted)" }}>Accept a swap request to see it here.</p>
                </div>
              : <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
                  {swaps.map(swap => (
                    <SwapCard
                      key={swap.id}
                      swap={swap}
                      myId={authUser?.id}
                      onMarkDone={setReviewSwap}
                      onLeaveReview={setLeaveReview}
                      isCompleted={completedIds.has(swap.id) || swap.status === "completed"}
                      hasReviewed={reviewedIds.has(swap.id)}
                    />
                  ))}
                </div>
            }
          </>
        )}

        {/* ── REVIEWS ── */}
        {activeTab==="reviews" && (
          <>
            <h2 style={{ fontSize:"15px", fontWeight:800, color:"var(--text)", margin:"0 0 16px" }}>
              Reviews <span style={{ fontWeight:600, color:"var(--muted)", fontSize:"13px" }}>({reviews.length})</span>
            </h2>
            {reviews.length === 0
              ? <div style={{ textAlign:"center", padding:"60px 20px", background:"var(--card)", borderRadius:"20px", border:"1px solid var(--border)" }}>
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px", opacity:.25 }}><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
                  <h3 style={{ fontSize:"16px", fontWeight:800, color:"var(--text)", marginBottom:"8px" }}>No reviews yet</h3>
                  <p style={{ fontSize:"13px", color:"var(--muted)" }}>After completing swaps, partners can leave reviews here.</p>
                </div>
              : <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
                  {reviews.map(rev => {
                    const rName = rev.reviewer?.full_name || rev.reviewer?.username || "Swapper";
                    const rInit = rName.split(" ").map((n:string)=>n[0]).join("").toUpperCase().slice(0,2);
                    return (
                      <div key={rev.id} style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"16px", padding:"16px 18px" }}>
                        <div style={{ display:"flex", gap:"12px", alignItems:"flex-start" }}>
                          <div style={{ width:"38px", height:"38px", borderRadius:"50%", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"13px", fontWeight:900, color:"white", flexShrink:0 }}>
                            {rInit}
                          </div>
                          <div style={{ flex:1 }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"4px" }}>
                              <p style={{ margin:0, fontSize:"13px", fontWeight:800, color:"var(--text)" }}>{rName}</p>
                              <span style={{ fontSize:"11px", color:"var(--muted)" }}>{timeAgo(rev.created_at)}</span>
                            </div>
                            <div style={{ display:"flex", gap:"2px", marginBottom:"6px" }}>
                              {[1,2,3,4,5].map(s => <svg key={s} width="13" height="13" viewBox="0 0 24 24" fill={s <= rev.rating ? "#f59e0b" : "none"} stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>)}
                            </div>
                            {rev.comment && <p style={{ margin:0, fontSize:"13px", color:"var(--text2,var(--muted))", lineHeight:1.6 }}>{rev.comment}</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
            }
          </>
        )}

        {/* ── DONATIONS ── */}
        {activeTab==="donations" && (
          <DonationsTab
            donations={donations}
            setDonations={setDonations}
            supabase={supabase}
          />
        )}

        {activeTab==="security" && (
          <SecurityTab />
        )}
      </div>

      {/* Mark as Done + Review Modal */}
      {reviewSwap && authUser && (
        <ReviewModal
          swap={reviewSwap}
          myId={authUser.id}
          onClose={() => setReviewSwap(null)}
          onDone={handleReviewDone}
        />
      )}

      {/* Leave Review Only Modal (for the other swapper) */}
      {leaveReview && authUser && (
        <LeaveReviewModal
          swap={leaveReview}
          myId={authUser.id}
          onClose={() => setLeaveReview(null)}
          onDone={handleLeaveReviewDone}
        />
      )}

      <style>{`
        @keyframes spin { to { transform:rotate(360deg) } }
        /* Tabs strip */
        .pf-tabs-strip {
          display: flex;
          gap: 4px;
          background: var(--card);
          padding: 5px;
          border-radius: 14px;
          border: 1px solid var(--border);
          margin-bottom: 24px;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          scroll-snap-type: x mandatory;
          width: 100%;
          box-sizing: border-box;
        }
        .pf-tabs-strip::-webkit-scrollbar { display: none; }
        .pf-tab-btn {
          flex-shrink: 0;
          scroll-snap-align: start;
          padding: 8px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          background: transparent;
          color: var(--muted);
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all .15s;
          white-space: nowrap;
        }
        .pf-tab-active { background: #16a34a !important; color: white !important; }
        .pf-tab-count { font-size: 10px; background: var(--hover); border-radius: 100px; padding: 1px 6px; color: var(--muted); }
        .pf-tab-count-active { background: rgba(255,255,255,.25) !important; color: white !important; }

        .pf-stats {
          display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:24px;
        }
        .pf-listings-grid {
          display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px;
        }
        .pf-listings-grid > div:hover .pf-card-img { transform: scale(1.07); }
        @media (max-width:700px) {
          /* Tabs strip */
        .pf-tabs-strip {
          display: flex;
          gap: 4px;
          background: var(--card);
          padding: 5px;
          border-radius: 14px;
          border: 1px solid var(--border);
          margin-bottom: 24px;
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
          scroll-snap-type: x mandatory;
          width: 100%;
          box-sizing: border-box;
        }
        .pf-tabs-strip::-webkit-scrollbar { display: none; }
        .pf-tab-btn {
          flex-shrink: 0;
          scroll-snap-align: start;
          padding: 8px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          background: transparent;
          color: var(--muted);
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all .15s;
          white-space: nowrap;
        }
        .pf-tab-active { background: #16a34a !important; color: white !important; }
        .pf-tab-count { font-size: 10px; background: var(--hover); border-radius: 100px; padding: 1px 6px; color: var(--muted); }
        .pf-tab-count-active { background: rgba(255,255,255,.25) !important; color: white !important; }

        .pf-stats { grid-template-columns:repeat(2,1fr); }
          .pf-listings-grid {
            display:flex; overflow-x:auto; gap:12px; padding-bottom:8px; scroll-snap-type:x mandatory;
            -webkit-overflow-scrolling:touch; scrollbar-width:none;
          }
          .pf-listings-grid::-webkit-scrollbar { display:none; }
          .pf-listings-grid > div { min-width:180px; scroll-snap-align:start; }
        }
      `}</style>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<EcoSwapLoading />}>
      <ProfileContent />
    </Suspense>
  );
}