"use client";

import { useState, lazy, Suspense } from "react";

const LocationDisplayMap = lazy(() => import("./LocationDisplayMap"));

interface Props {
  lat:        number;
  lng:        number;
  label?:     string;
  itemTitle?: string;
}

export default function LocationMapPopup({ lat, lng, label, itemTitle }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{
          display: "flex", alignItems: "center", gap: "7px",
          padding: "8px 14px", borderRadius: "10px", cursor: "pointer",
          border: "1.5px solid var(--border)", background: "var(--card)",
          fontSize: "12px", fontWeight: 700, color: "var(--text)",
          transition: "border-color .15s, background .15s",
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = "#16a34a"; e.currentTarget.style.background = "#f0fdf4"; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.background = "var(--card)"; }}
      >
        {/* View on map */}
      </button>

      {open && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,.7)", backdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "20px", animation: "lmpFade .2s ease",
          }}
        >
          <div style={{
            width: "100%", maxWidth: "620px",
            background: "var(--card)", borderRadius: "24px",
            border: "1px solid var(--border)",
            boxShadow: "0 24px 64px rgba(0,0,0,.25)",
            overflow: "hidden", animation: "lmpSlide .2s ease",
          }}>
            {/* Header */}
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 20px", borderBottom:"1px solid var(--border)" }}>
              <div>
                <p style={{ margin:0, fontSize:"14px", fontWeight:800, color:"var(--text)" }}>
                  Pickup Location
                </p>
                {label && (
                  <p style={{ margin:0, fontSize:"12px", color:"var(--muted)", marginTop:"2px" }}>{label}</p>
                )}
              </div>
              <button
                onClick={() => setOpen(false)}
                style={{ width:"32px", height:"32px", borderRadius:"50%", border:"1px solid var(--border)", background:"var(--hover)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"16px", color:"var(--muted)" }}
              >✕</button>
            </div>

            {/* Map */}
            <div style={{ padding:"0" }}>
              <Suspense fallback={
                <div style={{ height:"380px", display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:"12px" }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.3}}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
                  <p style={{ color:"var(--muted)", fontSize:"13px", fontWeight:600, margin:0 }}>Loading map…</p>
                </div>
              }>
                <LocationDisplayMap
                  lat={lat} lng={lng}
                  label={label} itemTitle={itemTitle}
                  radiusKm={2}
                />
              </Suspense>
            </div>

            {/* Footer */}
            <div style={{ padding:"12px 20px", borderTop:"1px solid var(--border)", background:"var(--hover,#f9fafb)" }}>
              <p style={{ margin:0, fontSize:"11px", color:"var(--muted)", display:"flex", alignItems:"center", gap:"5px" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"4px"}}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>Approximate area shown — exact address kept private for safety.
              </p>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes lmpFade  { from{opacity:0} to{opacity:1} }
        @keyframes lmpSlide { from{opacity:0;transform:translateY(12px) scale(.97)} to{opacity:1;transform:translateY(0) scale(1)} }
      `}</style>
    </>
  );
}