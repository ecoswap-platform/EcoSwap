"use client";

import Link from "next/link";
import { useUserLocation } from "@/hooks/useUserLocation";
import { haversineKm, formatDistance } from "@/lib/googleMaps";
import { Heart, MapPin } from "lucide-react";

const STATUS_CFG: Record<string, { bg: string; color: string; border: string; dot: string }> = {
  available: { bg: "var(--status-available-bg,#f0fdf4)", color: "var(--status-available-text,#15803d)", border: "var(--status-available-border,#bbf7d0)", dot: "#22c55e" },
  wanted:    { bg: "var(--status-wanted-bg,#fffbeb)",   color: "var(--status-wanted-text,#b45309)",   border: "var(--status-wanted-border,#fde68a)",   dot: "#f59e0b" },
  traded:    { bg: "var(--status-traded-bg,#f3f4f6)",   color: "var(--status-traded-text,#6b7280)",   border: "var(--status-traded-border,#e5e7eb)",   dot: "#9ca3af" },
};

export default function ItemCard({ item }: { item: any }) {
  const userCoords = useUserLocation();
  const statusKey  = (item.status ?? "available").toLowerCase();
  const st         = STATUS_CFG[statusKey] ?? STATUS_CFG.available;

  let distanceLabel: string | null = null;
  if (userCoords && item.latitude != null && item.longitude != null) {
    const km  = haversineKm(userCoords.lat, userCoords.lng, item.latitude, item.longitude);
    distanceLabel = formatDistance(km);
  }

  return (
    <Link href={`/items/${item.id}`} style={{ display: "block", height: "100%", textDecoration: "none" }} className="ic-link">
      <div className="ic-card">
        {/* Wishlist hover button */}
        <button onClick={e => e.preventDefault()} aria-label="Wishlist" className="ic-wishlist">
          <Heart size={13} strokeWidth={2} />
        </button>

        {/* Status badge */}
        <span className="ic-status-badge" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
          <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: st.dot, display: "inline-block", marginRight: "4px", flexShrink: 0 }} />
          {item.status}
        </span>

        {/* Distance badge */}
        {distanceLabel && (
          <span className="ic-dist-badge">
            <MapPin size={9} style={{ display:"inline", marginRight:"2px" }} />
            {distanceLabel}
          </span>
        )}

        {/* Image */}
        <div className="ic-img-wrap">
          {item.images?.length > 0
            ? <img src={item.images[0]} alt={item.title} loading="lazy" className="ic-img" />
            : <div className="ic-no-img">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity:.15 }}>
                  <path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </div>}
        </div>

        {/* Body */}
        <div className="ic-body">
          <p className="ic-category">{item.category}</p>
          <h3 className="ic-title">{item.title}</h3>
          <div className="ic-footer">
            <span className="ic-condition-chip">{item.condition}</span>
            {!distanceLabel && item.location_label && (
              <span className="ic-location-text">
                <MapPin size={9} style={{ display:"inline", marginRight:"2px" }} />
                {item.location_label.split(",")[0]}
              </span>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .ic-card { position:relative; display:flex; flex-direction:column; height:100%; overflow:hidden; border-radius:16px; border:1px solid var(--border); background:var(--card); box-shadow:0 1px 4px var(--shadow,rgba(0,0,0,.06)); transition:transform .2s ease, box-shadow .2s ease; }
        .ic-link:hover .ic-card { transform:translateY(-4px); box-shadow:0 8px 24px var(--shadow-md,rgba(0,0,0,.12)); }
        .ic-wishlist { position:absolute; right:10px; top:10px; z-index:10; width:30px; height:30px; border-radius:50%; background:var(--card); border:none; display:flex; align-items:center; justify-content:center; cursor:pointer; opacity:0; transition:opacity .15s; box-shadow:0 2px 8px rgba(0,0,0,.15); color:var(--muted); }
        .ic-link:hover .ic-wishlist { opacity:1; }
        .ic-status-badge { position:absolute; left:10px; top:10px; z-index:10; padding:3px 10px; border-radius:100px; font-size:10px; font-weight:700; letter-spacing:.3px; display:inline-flex; align-items:center; }
        .ic-dist-badge { position:absolute; bottom:56px; right:8px; z-index:10; padding:3px 8px; border-radius:100px; font-size:10px; font-weight:700; background:rgba(0,0,0,.62); color:white; backdrop-filter:blur(4px); display:flex; align-items:center; }
        .ic-img-wrap { height:176px; width:100%; overflow:hidden; background:var(--skeleton,#e5e7eb); }
        .ic-img { width:100%; height:100%; object-fit:cover; transition:transform .3s; }
        .ic-link:hover .ic-img { transform:scale(1.05); }
        .ic-no-img { height:100%; display:flex; align-items:center; justify-content:center; }
        .ic-body { flex:1; display:flex; flex-direction:column; padding:12px 14px; }
        .ic-category { font-size:10px; font-weight:800; color:var(--brand,#16a34a); text-transform:uppercase; letter-spacing:.6px; margin:0 0 4px; }
        .ic-title { flex:1; font-size:13px; font-weight:600; color:var(--text); line-height:1.4; margin:0 0 10px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .ic-footer { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .ic-condition-chip { font-size:11px; color:var(--muted); font-weight:500; }
        .ic-location-text { font-size:11px; color:var(--muted); font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:120px; display:flex; align-items:center; }
      `}</style>
    </Link>
  );
}
