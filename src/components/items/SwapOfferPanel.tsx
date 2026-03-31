"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import { useLanguage } from "@/providers/language.context";

interface OwnItem {
  id: string;
  title: string;
  category: string;
  images?: string[];
  status: string;
}

interface Props {
  targetItemId:    string;
  targetItemTitle: string;
}

export default function SwapOfferPanel({ targetItemId, targetItemTitle }: Props) {
  const { t } = useLanguage();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser } = useUserContext();

  const [open,       setOpen]       = useState(false);
  const [ownItems,   setOwnItems]   = useState<OwnItem[]>([]);
  const [selected,   setSelected]   = useState<string>("");
  const [message,    setMessage]    = useState("");
  const [loading,    setLoading]    = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  const fetchOwnItems = async () => {
    setLoading(true); setError(null);
    const supabase = createClient();
    // User ID comes from context — no network call, no lock, instantly available
    const userId = ctxUser?.id;
    if (!userId) { setError("Please log in to make a swap offer."); setLoading(false); return; }
    const { data, error: fetchErr } = await supabase
      .from("items")
      .select("id, title, category, images, status")
      .eq("owner_id", userId)
      .eq("status", "available")
      .neq("id", targetItemId);
    if (fetchErr) setError("Failed to load your items.");
    else setOwnItems(data ?? []);
    setLoading(false);
  };

  const handleOpen = () => { setOpen(true); if (ownItems.length === 0) fetchOwnItems(); };

  const handleSubmit = async () => {
    if (!selected) return;
    setSubmitting(true); setError(null);
    const res = await fetch("/api/swaps/send", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ offered_item_id: selected, wanted_item_id: targetItemId, message }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) { setError(data.error ?? "Failed to send swap request."); return; }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div style={{ background:"var(--brand-bg)", borderRadius:"16px", padding:"24px", border:"1.5px solid var(--brand-border)", textAlign:"center" }}>
        <div style={{ display:"flex", justifyContent:"center", marginBottom:"10px" }}><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div>
        <div style={{ fontSize:"15px", fontWeight:800, color:"var(--brand)", marginBottom:"4px" }}>{t("itemDetail.swapSent")}</div>
        <div style={{ fontSize:"12px", color:"var(--muted)", lineHeight:1.5 }}>
          {t("itemDetail.swapSentDesc")}
        </div>
        <div style={{ marginTop:"12px", padding:"10px", background:"var(--card)", borderRadius:"10px", border:"1px solid var(--border)", fontSize:"12px", color:"var(--muted)" }}>
          {t("itemDetail.notifyResponse")}
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <button onClick={handleOpen}
        style={{ width:"100%", padding:"15px 20px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"15px", fontWeight:800, cursor:"pointer", boxShadow:"0 4px 20px rgba(22,163,74,.35)", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
        Request a Swap
      </button>
    );
  }

  return (
    <div style={{ borderRadius:"16px", border:"1.5px solid var(--brand)", overflow:"hidden", background:"var(--card)", boxShadow:"0 4px 20px rgba(22,163,74,.12)" }}>
      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#16a34a,#166534)", padding:"14px 18px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <div style={{ fontSize:"14px", fontWeight:800, color:"white" }}>{t("itemDetail.offerSwap")}</div>
          <div style={{ fontSize:"11px", color:"rgba(255,255,255,.75)", marginTop:"2px" }}>For: <em style={{ fontStyle:"normal", fontWeight:600 }}>{targetItemTitle}</em></div>
        </div>
        <button onClick={() => setOpen(false)} style={{ background:"rgba(255,255,255,.2)", border:"none", borderRadius:"8px", width:"28px", height:"28px", color:"white", cursor:"pointer", fontSize:"14px", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
      </div>

      <div style={{ padding:"16px", display:"flex", flexDirection:"column", gap:"12px" }}>
        <p style={{ fontSize:"12px", color:"var(--muted)", margin:0, lineHeight:1.5 }}>Pick one of your items to offer:</p>

        {error && (
          <div style={{ padding:"10px 14px", background:"#fff1f2", borderRadius:"10px", border:"1px solid #fecdd3", fontSize:"12px", color:"#be123c", fontWeight:600 }}>{error}</div>
        )}

        {loading && <div style={{ padding:"24px", textAlign:"center", color:"var(--muted)", fontSize:"13px" }}>{t("common.loading")}</div>}

        {!loading && ownItems.length === 0 && (
          <div style={{ padding:"20px", textAlign:"center", background:"var(--hover)", borderRadius:"12px", border:"1px solid var(--border)" }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:"8px" }}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.3}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>
            <div style={{ fontSize:"13px", fontWeight:700, color:"var(--text)", marginBottom:"4px" }}>{t("itemDetail.noItemsToOffer")}</div>
            <div style={{ fontSize:"12px", color:"var(--muted)", marginBottom:"12px" }}>{t("itemDetail.listFirstDesc")}</div>
            <a href="/items/add" style={{ fontSize:"12px", fontWeight:700, color:"var(--brand)", textDecoration:"none" }}>+ List an Item →</a>
          </div>
        )}

        {!loading && ownItems.length > 0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:"8px", maxHeight:"200px", overflowY:"auto" }}>
            {ownItems.map(item => {
              const active = selected === item.id;
              return (
                <button key={item.id} onClick={() => setSelected(item.id)}
                  style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 12px", borderRadius:"12px", cursor:"pointer", border:`1.5px solid ${active ? "var(--brand)" : "var(--border)"}`, background:active?"var(--brand-bg)":"var(--input-bg)", textAlign:"left", transition:"all .15s" }}>
                  <div style={{ width:"44px", height:"44px", borderRadius:"8px", overflow:"hidden", background:"var(--skeleton)", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    {item.images?.[0]
                      ? <img src={item.images[0]} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                      : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.25}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:"13px", fontWeight:700, color:active?"var(--brand)":"var(--text)", lineHeight:1.3 }}>{item.title}</div>
                    <div style={{ fontSize:"11px", color:"var(--muted)", marginTop:"2px", textTransform:"capitalize" }}>{item.category}</div>
                  </div>
                  <div style={{ width:"18px", height:"18px", borderRadius:"50%", flexShrink:0, border:`2px solid ${active?"var(--brand)":"var(--border)"}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    {active && <div style={{ width:"8px", height:"8px", borderRadius:"50%", background:"var(--brand)" }} />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Optional message */}
        {selected && (
          <div>
            <label style={{ fontSize:"11px", fontWeight:700, color:"var(--muted)", display:"block", marginBottom:"6px" }}>{t("itemDetail.messageOptional").toUpperCase()}</label>
            <textarea value={message} onChange={e => setMessage(e.target.value)} rows={2}
              placeholder={t("itemDetail.messagePlaceholder")}
              style={{ width:"100%", padding:"10px 12px", borderRadius:"10px", border:"1.5px solid var(--border)", background:"var(--input-bg)", color:"var(--text)", fontSize:"12px", resize:"none", outline:"none", boxSizing:"border-box" }}
            />
          </div>
        )}

        {!loading && ownItems.length > 0 && (
          <button onClick={handleSubmit} disabled={!selected || submitting}
            style={{ width:"100%", padding:"13px", borderRadius:"12px", border:"none", background:selected?"linear-gradient(135deg,#16a34a,#166534)":"var(--hover)", color:selected?"white":"var(--muted)", fontSize:"14px", fontWeight:700, cursor:selected&&!submitting?"pointer":"not-allowed", transition:"all .2s", display:"flex", alignItems:"center", justifyContent:"center", gap:"6px" }}>
            {submitting ? (
              <>
                <svg style={{ width:"14px", height:"14px", animation:"spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
                  <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke="white" strokeWidth="4"/>
                  <path style={{ opacity:.75 }} fill="white" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Sending…
              </>
            ) : selected ? t("itemDetail.sendSwap") : t("itemDetail.selectItem")}
          </button>
        )}
      </div>
      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );
}