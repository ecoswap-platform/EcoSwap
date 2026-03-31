"use client";

import { useEffect, useRef, useState } from "react";
import LocationMapPopup from "./LocationMapPopup";

interface Props {
  lat:         number;
  lng:         number;
  label?:      string;
  itemTitle?:  string;
  interactive?: boolean;  // true = full pan/zoom, false (default) = read-only mini preview
}

export default function MiniMap({ lat, lng, label, itemTitle, interactive = false }: Props) {
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef    = useRef<any>(null);
  const libRef    = useRef<any>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        // Always use Leaflet/OSM — skip Google Maps entirely to avoid billing errors
        const L = await new Promise<any>((resolve, reject) => {
            if ((window as any).L) { resolve((window as any).L); return; }
            if (!document.querySelector('link[href*="leaflet"]')) {
              const link = document.createElement("link");
              link.rel = "stylesheet";
              link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
              document.head.appendChild(link);
            }
            if (document.querySelector('script[src*="leaflet"]')) {
              const wait = setInterval(() => {
                if ((window as any).L) { clearInterval(wait); resolve((window as any).L); }
              }, 50);
              return;
            }
            const script = document.createElement("script");
            script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
            script.onload = () => resolve((window as any).L);
            script.onerror = reject;
            document.head.appendChild(script);
          });

        if (cancelled || !mapDivRef.current) return;

        const map = L.map(mapDivRef.current, {
          scrollWheelZoom: interactive,
          dragging:        interactive,
          touchZoom:       interactive,
          doubleClickZoom: interactive,
          zoomControl:     interactive,
          attributionControl: interactive,
        }).setView([lat, lng], 13);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
        }).addTo(map);
        mapRef.current = map;

        // Approximate area circle
        L.circle([lat, lng], {
          radius: 2000, color: "#16a34a", fillColor: "#16a34a",
          fillOpacity: 0.12, weight: 1.5,
        }).addTo(map);

        // Green pin
        const icon = L.divIcon({
          html: `<div style="width:22px;height:22px;border-radius:50%;background:#16a34a;border:3px solid white;box-shadow:0 3px 10px rgba(22,163,74,.55)"></div>`,
          className: "", iconSize: [22, 22], iconAnchor: [11, 11],
        });
        L.marker([lat, lng], { icon }).addTo(map);

        setReady(true);
      } catch {
        setReady(true);
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current) { try { mapRef.current.remove(); } catch {} }
      mapRef.current = null;
    };
  }, [lat, lng]);

  return (
    <div style={{ position:"relative", borderRadius:"16px", overflow:"hidden", border:"1px solid var(--border)", height:"180px", cursor:"pointer", isolation:"isolate" }}>
      {/* The map canvas — fills entire container */}
      <div ref={mapDivRef} style={{ height:"100%", width:"100%" }} />

      {/* Loading skeleton */}
      {!ready && (
        <div style={{
          position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center",
          background:"var(--skeleton,#f3f4f6)", gap:"8px", flexDirection:"column",
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.25}}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
          <span style={{ fontSize:"11px", color:"var(--muted)", fontWeight:600 }}>Loading map…</span>
        </div>
      )}

      {/* Location label pill at bottom-left */}
      {label && (
        <div style={{
          position:"absolute", bottom:"8px", left:"8px",
          background:"rgba(255,255,255,.92)", backdropFilter:"blur(6px)",
          borderRadius:"100px", padding:"3px 10px",
          fontSize:"11px", fontWeight:700, color:"#166534",
          boxShadow:"0 2px 8px rgba(0,0,0,.15)", pointerEvents:"none",
        }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{label}
        </div>
      )}

      {/* "View on map" button at bottom-right */}
      <div style={{ position:"absolute", bottom:"8px", right:"8px", zIndex:10 }}>
        <LocationMapPopup lat={lat} lng={lng} label={label} itemTitle={itemTitle} />
      </div>
    </div>
  );
}