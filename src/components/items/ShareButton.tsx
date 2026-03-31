"use client";
import { useState } from "react";
import { useLanguage } from "@/providers/language.context";

export default function ShareButton({ title }: { title: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [open,   setOpen]   = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`Check out "${title}" on EcoSwap\n${url}`)}`, "_blank");
  };

  return (
    <div style={{ position:"relative" }}>
      <button onClick={() => setOpen(v => !v)}
        style={{ width:"100%", padding:"11px 20px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--card)", color:"var(--muted)", fontSize:"13px", fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"6px", transition:"border-color .15s" }}
        onMouseEnter={e => e.currentTarget.style.borderColor="var(--brand)"}
        onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}
      >
        
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        {t("itemDetail.share")}
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position:"fixed", inset:0, zIndex:10 }} />
          <div style={{ position:"absolute", bottom:"calc(100% + 8px)", left:0, right:0, background:"var(--card)", borderRadius:"16px", border:"1px solid var(--border)", boxShadow:"0 8px 32px rgba(0,0,0,.18)", overflow:"hidden", zIndex:20 }}>

            <button onClick={shareWhatsApp}
              style={{ width:"100%", padding:"14px 18px", border:"none", background:"transparent", display:"flex", alignItems:"center", gap:"12px", cursor:"pointer", textAlign:"left", transition:"background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background="var(--hover)"}
              onMouseLeave={e => e.currentTarget.style.background="transparent"}
            >
              <span style={{ width:"36px", height:"36px", borderRadius:"10px", background:"var(--section-green,rgba(22,163,74,.12))", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"18px", flexShrink:0 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#25d366" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.5 10.5 19.79 19.79 0 01.5 1.82 2 2 0 012.5 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.86-.86a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 14.43v2.49z"/></svg></span>
              <div>
                <div style={{ fontSize:"13px", fontWeight:700, color:"var(--text)" }}>{t("itemDetail.shareWhatsApp")}</div>
                <div style={{ fontSize:"11px", color:"var(--muted)", marginTop:"1px" }}>{t("itemDetail.sendFriend")}</div>
              </div>
            </button>

            <div style={{ height:"1px", background:"var(--border)", margin:"0 16px" }} />

            <button onClick={copyLink}
              style={{ width:"100%", padding:"14px 18px", border:"none", background:"transparent", display:"flex", alignItems:"center", gap:"12px", cursor:"pointer", textAlign:"left", transition:"background .15s" }}
              onMouseEnter={e => e.currentTarget.style.background="var(--hover)"}
              onMouseLeave={e => e.currentTarget.style.background="transparent"}
            >
              <span style={{ width:"36px", height:"36px", borderRadius:"10px", background:"var(--hover)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"18px", flexShrink:0 }}>
                {copied
                ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
              }
              </span>
              <div>
                <div style={{ fontSize:"13px", fontWeight:700, color:"var(--text)" }}>{copied ? t("itemDetail.linkCopied") : t("itemDetail.copyLink")}</div>
                <div style={{ fontSize:"11px", color:"var(--muted)", marginTop:"1px" }}>{copied ? t("itemDetail.pasteAnywhere") : t("itemDetail.copyUrl")}</div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}