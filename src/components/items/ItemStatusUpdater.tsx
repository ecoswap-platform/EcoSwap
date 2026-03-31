"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import { useLanguage } from "@/providers/language.context";

interface Props {
  itemId:      string;
  ownerId:     string;
  currentStatus: string;
}

// STATUS_OPTIONS defined inside component to access t()
type StatusOption = { value: string; label: string; dot: string; desc: string };

export default function ItemStatusUpdater({ itemId, ownerId, currentStatus }: Props) {
  const { t } = useLanguage();
  const STATUS_OPTIONS: StatusOption[] = [
    { value: "available", label: t("badges.available"), dot: "#22c55e", desc: t("itemDetail.statusVisible") },
    { value: "wanted",    label: t("badges.wanted"),    dot: "#f59e0b", desc: t("itemDetail.statusLooking") },
    { value: "traded",    label: t("badges.traded"),    dot: "#9ca3af", desc: t("itemDetail.statusTraded") },
  ];
  const [status,   setStatus]   = useState(currentStatus);
  const [isOwner,  setIsOwner]  = useState(false);
  const [open,     setOpen]     = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [saved,    setSaved]    = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser } = useUserContext();

  useEffect(() => {
    // Check ownership directly from context — no network call needed
    if (ctxUser?.id === ownerId) setIsOwner(true);
    else setIsOwner(false);
  }, [ctxUser?.id, ownerId]);

  if (!isOwner) return null;

  const current = STATUS_OPTIONS.find(s => s.value === status) ?? STATUS_OPTIONS[0];

  const handleUpdate = async (newStatus: string) => {
    if (newStatus === status) { setOpen(false); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update");
      setStatus(newStatus);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
      setOpen(false);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(o => !o)}
        disabled={saving}
        style={{
          display: "flex", alignItems: "center", gap: "8px",
          padding: "9px 14px", borderRadius: "12px", cursor: "pointer",
          border: "1.5px dashed var(--brand-border, #bbf7d0)",
          background: "var(--brand-bg, #f0fdf4)",
          fontSize: "12px", fontWeight: 700, color: "var(--brand)",
          transition: "background .15s",
          width: "100%", justifyContent: "center",
        }}
      >
        {saving ? t("common.loading") : saved ? t("common.done") : <>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 010 14.14M4.93 4.93a10 10 0 000 14.14"/></svg>
          <span>Update item status</span>
          <span style={{ marginLeft: "auto", fontSize: "10px", color: "var(--muted)", display:"flex", alignItems:"center", gap:"4px" }}>
            <span style={{ width:"8px", height:"8px", borderRadius:"50%", background:current.dot, display:"inline-block" }} />
            {current.label}
          </span>
        </>}
      </button>

      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0,
            background: "var(--card)", border: "1px solid var(--border)",
            borderRadius: "16px", padding: "8px", zIndex: 50,
            boxShadow: "0 12px 36px rgba(0,0,0,.15)",
            animation: "suDrop .15s ease",
          }}>
            <p style={{ fontSize: "11px", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", margin: "4px 8px 8px" }}>
              Set item status
            </p>
            {STATUS_OPTIONS.map(opt => (
              <button key={opt.value} onClick={() => handleUpdate(opt.value)}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: "12px",
                  padding: "10px 12px", borderRadius: "10px", border: "none",
                  background: status === opt.value ? "var(--brand-bg, #f0fdf4)" : "transparent",
                  cursor: "pointer", textAlign: "left",
                  outline: status === opt.value ? "1.5px solid var(--brand-border,#bbf7d0)" : "none",
                }}
                onMouseEnter={e => { if (status !== opt.value) e.currentTarget.style.background = "var(--hover, #f3f4f6)"; }}
                onMouseLeave={e => { if (status !== opt.value) e.currentTarget.style.background = "transparent"; }}
              >
                <span style={{ width:"12px", height:"12px", borderRadius:"50%", background:opt.dot, display:"inline-block", flexShrink:0 }} />
                <div>
                  <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "var(--text)" }}>{opt.label}</p>
                  <p style={{ margin: 0, fontSize: "11px", color: "var(--muted)" }}>{opt.desc}</p>
                </div>
                {status === opt.value && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto"}}><polyline points="20 6 9 17 4 12"/></svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}

      {error && <p style={{ margin: "6px 0 0", fontSize: "12px", color: "#ef4444", fontWeight: 600 }}>{error}</p>}

      <style>{`@keyframes suDrop { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:translateY(0)} }`}</style>
    </div>
  );
}