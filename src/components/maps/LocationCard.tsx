"use client";

import { useState } from "react";
import { useUserLocation, haversineKm, formatDistance } from "@/hooks/useUserLocation";
import MiniMap from "./MiniMap";

interface Props {
  lat:        number;
  lng:        number;
  label?:     string;
  itemTitle?: string;
}

export default function LocationCard({ lat, lng, label, itemTitle }: Props) {
  const [open, setOpen] = useState(false);
  const userCoords = useUserLocation();

  const distLabel = userCoords
    ? formatDistance(haversineKm(userCoords.lat, userCoords.lng, lat, lng))
    : "Location";

  return (
    <>
      {/*
        Split card — left half: distance info, right half: map preview
        Clicking anywhere opens the full popup map.
        Nothing is rendered outside this card.
      */}
      <div onClick={() => setOpen(true)} className="lc-wrap">

        {/* ─── Left: distance info ─── */}
        <div className="lc-left">
          <div className="lc-pin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
          <div>
            <p className="lc-dist">{distLabel}</p>
            {label && <p className="lc-loc">{label}</p>}
            <p className="lc-hint">Tap to view map</p>
          </div>
        </div>

        {/* ─── Right: map (pointer-events off so card click fires) ─── */}
        <div className="lc-map">
          <MiniMap lat={lat} lng={lng} itemTitle={itemTitle} />
          {/* dark overlay on hover */}
          <div className="lc-overlay" />
        </div>
      </div>

      {/* ─── Full-screen popup ─── */}
      {open && (
        <div
          className="lc-modal-bg"
          onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div className="lc-modal">
            <div className="lc-modal-hdr">
              <span className="lc-modal-title"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{label ?? "Item Location"}</span>
              <button className="lc-modal-close" onClick={() => setOpen(false)}>✕</button>
            </div>
            <div className="lc-modal-map">
              <MiniMap lat={lat} lng={lng} label={label} itemTitle={itemTitle} interactive={true} />
            </div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"10px" }}>
              {label && (
                <p className="lc-modal-sub" style={{ margin:0 }}>{label} · Approximate area shown for privacy</p>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display:"inline-flex", alignItems:"center", gap:"7px",
                  padding:"9px 16px", borderRadius:"10px",
                  background:"#4285f4", color:"white",
                  fontSize:"12px", fontWeight:700, textDecoration:"none",
                  boxShadow:"0 2px 8px rgba(66,133,244,.35)",
                  flexShrink:0,
                }}
                onClick={e => e.stopPropagation()}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                View in Google Maps
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      )}

      <style>{`
        /* ── Split card ── */
        .lc-wrap {
          display: grid;
          grid-template-columns: 1fr 1fr;   /* exactly 50/50 */
          border-radius: 16px;
          border: 1px solid var(--border);
          overflow: hidden;
          cursor: pointer;
          height: 110px;
          transition: border-color .2s, box-shadow .2s;
          box-shadow: 0 1px 4px var(--shadow);
          isolation: isolate;
          position: relative;
          z-index: 1;
        }
        .lc-wrap:hover {
          border-color: #16a34a;
          box-shadow: 0 4px 16px rgba(22,163,74,.18);
        }

        /* Left */
        .lc-left {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 12px;
          background: var(--card);
        }
        .lc-pin {
          width: 38px; height: 38px; flex-shrink: 0;
          background: linear-gradient(135deg,#16a34a,#166534);
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
          box-shadow: 0 2px 8px rgba(22,163,74,.35);
        }
        .lc-dist {
          font-size: 17px; font-weight: 900; color: var(--text);
          margin: 0 0 1px; line-height: 1.1;
        }
        .lc-loc  {
          font-size: 11px; color: var(--muted); margin: 0 0 2px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          max-width: 130px;
        }
        .lc-hint {
          font-size: 10px; color: var(--brand); font-weight: 700; margin: 0;
        }

        /* Right map */
        .lc-map {
          position: relative;
          overflow: hidden;
          height: 100%;
          pointer-events: none;   /* let click bubble to .lc-wrap */
          isolation: isolate;
        }
        .lc-map > * { height: 100% !important; border-radius: 0 !important; border: none !important; }
        .lc-overlay {
          position: absolute; inset: 0;
          background: rgba(0,0,0,0);
          transition: background .2s;
        }
        .lc-wrap:hover .lc-overlay { background: rgba(0,0,0,.12); }

        /* ── Modal ── */
        .lc-modal-bg {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(0,0,0,.7); backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center;
          padding: 20px;
        }
        .lc-modal {
          background: var(--card); border-radius: 24px; padding: 20px;
          width: 100%; max-width: 620px;
          display: flex; flex-direction: column; gap: 14px;
          box-shadow: 0 24px 80px rgba(0,0,0,.4);
        }
        .lc-modal-hdr {
          display: flex; align-items: center; justify-content: space-between;
        }
        .lc-modal-title { font-size: 15px; font-weight: 800; color: var(--text); }
        .lc-modal-close {
          width: 30px; height: 30px; border-radius: 50%;
          border: none; background: var(--hover,#f3f4f6);
          cursor: pointer; font-size: 14px; color: var(--text);
          display: flex; align-items: center; justify-content: center;
        }
        .lc-modal-map { height: 360px; border-radius: 16px; overflow: hidden; }
        .lc-modal-map > * { height: 100% !important; border-radius: 0 !important; border: none !important; }
        .lc-modal-sub { font-size: 12px; color: var(--muted); margin: 0; }
      `}</style>
    </>
  );
}