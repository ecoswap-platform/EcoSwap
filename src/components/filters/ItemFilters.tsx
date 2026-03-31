"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useLanguage } from "@/providers/language.context";

interface Props {
  onFilterChange: (filters: {
    urgency?:   string;
    nearbyKm?:  number;
    status?:    string;
    condition?: string;
  }) => void;
}

export default function ItemFilters({ onFilterChange }: Props) {
  const { t } = useLanguage();
  const userCoords = useUserLocation();

  const URGENCY_OPTIONS = [
    { value:"high",   label:t("filters.high"),   dot:"#ef4444" },
    { value:"medium", label:t("filters.medium"), dot:"#f59e0b" },
    { value:"low",    label:t("filters.low"),    dot:"#22c55e" },
  ];
  const STATUS_OPTIONS    = [t("badges.available"), t("badges.wanted"), t("badges.traded")];
  const CONDITION_OPTIONS = [t("items.brandNew"), t("items.likeNew"), t("items.good"), t("items.fair")];

  const [urgency,    setUrgency]    = useState("");
  const [status,     setStatus]     = useState("");
  const [condition,  setCondition]  = useState("");

  // Distance slider: null = not touched (inactive), number = user set value
  const [sliderVal,     setSliderVal]     = useState(50);      // display value
  const [distanceTouched, setDistanceTouched] = useState(false); // only active when explicitly set

  useEffect(() => {
    onFilterChange({
      urgency:   urgency   || undefined,
      status:    status    || undefined,
      condition: condition || undefined,
      nearbyKm:  (distanceTouched && userCoords) ? sliderVal : undefined,
    });
  }, [urgency, status, condition, sliderVal, distanceTouched, userCoords]);

  const hasFilters = urgency || status || condition || distanceTouched;
  const reset = () => {
    setUrgency("");
    setStatus("");
    setCondition("");
    setSliderVal(50);
    setDistanceTouched(false);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
      <div style={{ borderRadius:"16px", border:"1px solid var(--border)", background:"var(--card)", padding:"20px", boxShadow:"0 1px 4px var(--shadow)" }}>

        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"20px" }}>
          <h2 style={{ fontSize:"14px", fontWeight:800, color:"var(--text)", margin:0 }}>Filters</h2>
          {hasFilters && (
            <button onClick={reset} style={{ fontSize:"11px", fontWeight:700, color:"var(--brand)", background:"none", border:"none", cursor:"pointer" }}>
              Reset all
            </button>
          )}
        </div>

        {/* ── Urgency ── */}
        <div style={{ marginBottom:"20px" }}>
          <p style={{ fontSize:"10px", fontWeight:800, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".8px", margin:"0 0 10px" }}>Urgency</p>
          <div style={{ display:"flex", flexDirection:"column", gap:"4px" }}>
            {URGENCY_OPTIONS.map(opt => (
              <button key={opt.value}
                onClick={() => setUrgency(urgency === opt.value ? "" : opt.value)}
                style={{ display:"flex", alignItems:"center", gap:"10px", padding:"9px 12px",
                  borderRadius:"10px", border:"none", cursor:"pointer", textAlign:"left",
                  background: urgency === opt.value ? "var(--brand-bg,#f0fdf4)" : "transparent",
                  transition:"background .15s" }}
                onMouseEnter={e => { if (urgency !== opt.value) e.currentTarget.style.background = "var(--hover,#f3f4f6)"; }}
                onMouseLeave={e => { if (urgency !== opt.value) e.currentTarget.style.background = "transparent"; }}>
                <span style={{ width:"9px", height:"9px", borderRadius:"50%", background:opt.dot, flexShrink:0 }} />
                <span style={{ flex:1, fontSize:"13px", fontWeight:600, color: urgency === opt.value ? "var(--brand)" : "var(--text)" }}>
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Distance Slider ── */}
        <div style={{ marginBottom:"20px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"10px" }}>
            <p style={{ fontSize:"10px", fontWeight:800, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".8px", margin:0 }}>
              Distance
            </p>
            {distanceTouched && (
              <span style={{ fontSize:"11px", fontWeight:700, color:"var(--brand)" }}>
                {sliderVal} km
              </span>
            )}
          </div>

          {!userCoords ? (
            <p style={{ fontSize:"11px", color:"var(--muted)", fontStyle:"italic", margin:0, display:"flex", alignItems:"center", gap:"5px" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              Allow location access to filter by distance
            </p>
          ) : (
            <>
              <div style={{ position:"relative" }}>
                <input
                  type="range"
                  min={1} max={100} step={1}
                  value={sliderVal}
                  onChange={e => {
                    setSliderVal(Number(e.target.value));
                    setDistanceTouched(true);
                  }}
                  style={{ width:"100%", accentColor:"#16a34a", cursor:"pointer" }}
                />
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:"10px", color:"var(--muted)", fontWeight:600, marginTop:"4px" }}>
                <span>1 km</span>
                <span style={{ color: distanceTouched ? "var(--brand)" : "var(--muted)", fontWeight: distanceTouched ? 700 : 600 }}>
                  {distanceTouched ? `${t("filters.within")} ${sliderVal} km` : t("filters.notSet")}
                </span>
                <span>100 km</span>
              </div>
              {distanceTouched && (
                <button onClick={() => { setSliderVal(50); setDistanceTouched(false); }}
                  style={{ marginTop:"6px", fontSize:"10px", fontWeight:700, color:"var(--muted)", background:"none", border:"none", cursor:"pointer", padding:0 }}>
                  ✕ Clear distance
                </button>
              )}
            </>
          )}
        </div>

        {/* ── Status ── */}
        <div style={{ marginBottom:"20px" }}>
          <p style={{ fontSize:"10px", fontWeight:800, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".8px", margin:"0 0 10px" }}>Status</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:"6px" }}>
            {STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => setStatus(status === s ? "" : s)}
                style={{ padding:"5px 12px", borderRadius:"100px", cursor:"pointer",
                  border:`1.5px solid ${status === s ? "var(--brand)" : "var(--border)"}`,
                  background: status === s ? "var(--brand-bg,#f0fdf4)" : "var(--hover,#f3f4f6)",
                  color: status === s ? "var(--brand)" : "var(--text)",
                  fontSize:"12px", fontWeight:700, transition:"all .15s" }}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* ── Condition ── */}
        <div>
          <p style={{ fontSize:"10px", fontWeight:800, color:"var(--muted)", textTransform:"uppercase", letterSpacing:".8px", margin:"0 0 10px" }}>Condition</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:"6px" }}>
            {CONDITION_OPTIONS.map(c => (
              <button key={c} onClick={() => setCondition(condition === c ? "" : c)}
                style={{ padding:"5px 12px", borderRadius:"100px", cursor:"pointer",
                  border:`1.5px solid ${condition === c ? "var(--brand)" : "var(--border)"}`,
                  background: condition === c ? "var(--brand-bg,#f0fdf4)" : "var(--hover,#f3f4f6)",
                  color: condition === c ? "var(--brand)" : "var(--text)",
                  fontSize:"12px", fontWeight:700, transition:"all .15s" }}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Link href="/items/add">
        <button style={{ width:"100%", borderRadius:"16px",
          background:"linear-gradient(135deg,#16a34a,#166534)",
          padding:"14px", fontSize:"13px", fontWeight:700, color:"white", border:"none",
          cursor:"pointer", boxShadow:"0 4px 16px rgba(22,163,74,.28)", transition:"opacity .15s" }}
          onMouseEnter={e => (e.currentTarget.style.opacity=".88")}
          onMouseLeave={e => (e.currentTarget.style.opacity="1")}>
          Post an Item
        </button>
      </Link>

      <style>{`
        input[type=range] { -webkit-appearance:none; height:4px; border-radius:4px; background:linear-gradient(to right, #16a34a var(--val, 49%), var(--border) var(--val, 49%)); outline:none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:#16a34a; cursor:pointer; border:2px solid white; box-shadow:0 1px 6px rgba(0,0,0,.2); }
        input[type=range]::-moz-range-thumb { width:18px; height:18px; border-radius:50%; background:#16a34a; cursor:pointer; border:2px solid white; box-shadow:0 1px 6px rgba(0,0,0,.2); }
      `}</style>
    </div>
  );
}