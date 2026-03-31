"use client";

import { useState } from "react";
import { useUserContext } from "@/providers/user.context";
import { useRouter } from "next/navigation";

const REASONS = [
  "Spam or misleading",
  "Prohibited or illegal item",
  "Inappropriate content",
  "Duplicate listing",
  "Wrong category",
  "Scam or fraud",
  "Other",
];

interface Props {
  itemId: string;
  itemTitle: string;
  ownerId: string;
}

export default function ReportItemButton({ itemId, itemTitle, ownerId }: Props) {
  const router = useRouter();
  const { user, authState } = useUserContext();

  const [open,    setOpen]    = useState(false);
  const [reason,  setReason]  = useState("");
  const [details, setDetails] = useState("");
  const [saving,  setSaving]  = useState(false);
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState("");

  const handleOpen = () => {
    if (authState === "out" || !user) {
      router.push("/login");
      return;
    }
    if (user.id === ownerId) {
      setError("You cannot report your own item.");
      setOpen(true);
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!reason) { setError("Please select a reason."); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/items/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, reason, details }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit report.");
        setSaving(false);
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    }
    setSaving(false);
  };

  const handleClose = () => {
    setOpen(false);
    setReason("");
    setDetails("");
    setError("");
    setDone(false);
  };

  return (
    <>
      <button className="ip-btn-report" onClick={handleOpen}>
        🚩 Report Item
      </button>

      {open && (
        <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,.65)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}
          onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
          <div style={{ background:"var(--card)", borderRadius:"24px", border:"1px solid var(--border)", width:"100%", maxWidth:"460px", padding:"28px", boxShadow:"0 24px 64px rgba(0,0,0,.3)" }}>

            {done ? (
              // Success state
              <div style={{ textAlign:"center", padding:"12px 0" }}>
                <div style={{ width:"60px", height:"60px", borderRadius:"50%", background:"#f0fdf4", border:"2px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h3 style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", margin:"0 0 8px" }}>Report Submitted</h3>
                <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.7, margin:"0 0 24px" }}>
                  Thank you for helping keep EcoSwap safe. Our team will review this report within 24–48 hours.
                </p>
                <button onClick={handleClose}
                  style={{ padding:"11px 28px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:"pointer" }}>
                  Done
                </button>
              </div>
            ) : (
              <>
                {/* Header */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"20px" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                    <div style={{ width:"40px", height:"40px", borderRadius:"12px", background:"#fff1f2", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
                    </div>
                    <div>
                      <h3 style={{ fontSize:"16px", fontWeight:900, color:"var(--text)", margin:0 }}>Report Item</h3>
                      <p style={{ fontSize:"12px", color:"var(--muted)", margin:0 }}>Help us keep EcoSwap safe</p>
                    </div>
                  </div>
                  <button onClick={handleClose}
                    style={{ width:"30px", height:"30px", borderRadius:"50%", border:"none", background:"var(--hover)", cursor:"pointer", fontSize:"16px", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--muted)" }}>
                    ✕
                  </button>
                </div>

                {/* Item title pill */}
                <div style={{ padding:"8px 12px", borderRadius:"10px", background:"var(--hover)", border:"1px solid var(--border)", marginBottom:"18px", fontSize:"13px", fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                  📦 {itemTitle}
                </div>

                {user?.id === ownerId ? (
                  <p style={{ fontSize:"13px", color:"#dc2626", fontWeight:600, textAlign:"center", padding:"16px" }}>You cannot report your own item.</p>
                ) : (
                  <>
                    {/* Reason selection */}
                    <p style={{ fontSize:"11px", fontWeight:800, color:"var(--muted)", letterSpacing:".4px", margin:"0 0 10px", textTransform:"uppercase" }}>Select a reason *</p>
                    <div style={{ display:"flex", flexDirection:"column", gap:"6px", marginBottom:"16px" }}>
                      {REASONS.map(r => (
                        <button key={r} onClick={() => setReason(r)}
                          style={{ padding:"10px 14px", borderRadius:"10px", border:`1.5px solid ${reason===r ? "#dc2626" : "var(--border)"}`, background:reason===r ? "#fff1f2" : "var(--card)", color:reason===r ? "#dc2626" : "var(--text)", fontSize:"13px", fontWeight:reason===r ? 700 : 500, cursor:"pointer", textAlign:"left", transition:"all .15s", display:"flex", alignItems:"center", gap:"10px" }}>
                          <span style={{ width:"16px", height:"16px", borderRadius:"50%", border:`2px solid ${reason===r ? "#dc2626" : "var(--border)"}`, background:reason===r ? "#dc2626" : "transparent", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                            {reason===r && <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:"white", display:"block" }} />}
                          </span>
                          {r}
                        </button>
                      ))}
                    </div>

                    {/* Optional details */}
                    <p style={{ fontSize:"11px", fontWeight:800, color:"var(--muted)", letterSpacing:".4px", margin:"0 0 8px", textTransform:"uppercase" }}>Additional details (optional)</p>
                    <textarea value={details} onChange={e => setDetails(e.target.value)} rows={2}
                      placeholder="Any extra context that might help our review team…"
                      style={{ width:"100%", padding:"10px 12px", borderRadius:"10px", border:"1.5px solid var(--input-border)", background:"var(--input-bg)", color:"var(--text)", fontSize:"13px", resize:"none", outline:"none", fontFamily:"inherit", boxSizing:"border-box", marginBottom:"14px" }} />

                    {error && <p style={{ fontSize:"12px", color:"#dc2626", fontWeight:600, margin:"0 0 12px" }}>{error}</p>}

                    <div style={{ display:"flex", gap:"10px" }}>
                      <button onClick={handleClose}
                        style={{ flex:1, padding:"11px", borderRadius:"12px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
                        Cancel
                      </button>
                      <button onClick={handleSubmit} disabled={saving || !reason}
                        style={{ flex:1, padding:"11px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#dc2626,#b91c1c)", color:"white", fontSize:"13px", fontWeight:800, cursor:saving||!reason?"not-allowed":"pointer", opacity:saving||!reason?0.65:1 }}>
                        {saving ? "Submitting…" : "Submit Report"}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
