"use client";

import { useEffect, useRef, useState } from "react";
import { loadMaps, haversineKm, formatDistance, type MapLib } from "@/lib/googleMaps";
import { useUserLocation } from "@/hooks/useUserLocation";

interface Props {
  lat:        number;
  lng:        number;
  label?:     string;
  itemTitle?: string;
  radiusKm?:  number;
}

// SVG pin for use inside HTML strings (Leaflet popups / Google InfoWindow)
// Must use plain CSS style string — NOT JSX object syntax
const PIN_HTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style="display:inline;margin-right:3px"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>`;

export default function LocationDisplayMap({ lat, lng, label, itemTitle, radiusKm = 2 }: Props) {
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef    = useRef<any>(null);
  const libRef    = useRef<MapLib | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [distStr,  setDistStr]  = useState<string | null>(null);
  const userCoords = useUserLocation();

  useEffect(() => {
    if (!mapDivRef.current || mapRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        const lib = await loadMaps();
        if (cancelled || !mapDivRef.current) return;
        libRef.current = lib;

        if (lib.type === "google") {
          const gm  = lib.g;
          const map = new gm.Map(mapDivRef.current, {
            center: { lat, lng }, zoom: 13,
            mapTypeControl:false, streetViewControl:false, fullscreenControl:false,
            zoomControlOptions: { position: gm.ControlPosition.RIGHT_BOTTOM },
          });
          mapRef.current = map;

          new gm.Circle({ center:{lat,lng}, radius:radiusKm*1000, map,
            fillColor:"#16a34a", fillOpacity:0.12,
            strokeColor:"#16a34a", strokeWeight:2, strokeOpacity:0.5, clickable:false });

          const marker = new gm.Marker({
            position:{lat,lng}, map, title:itemTitle,
            icon:{ path:gm.SymbolPath.CIRCLE, scale:12, fillColor:"#16a34a", fillOpacity:1, strokeColor:"#fff", strokeWeight:3 },
          });
          const iw = new gm.InfoWindow({
            content:`<div style="font-size:13px;font-weight:700;padding:2px 4px">${PIN_HTML}${label ?? "Item area"}<br><span style="font-size:11px;color:#6b7280;font-weight:400">Approximate location</span></div>`,
          });
          marker.addListener("click", () => iw.open(map, marker));
        } else {
          const L   = lib.L;
          const map = L.map(mapDivRef.current, { scrollWheelZoom:false, attributionControl:true })
            .setView([lat, lng], 13);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution:'© <a href="https://openstreetmap.org">OpenStreetMap</a>', maxZoom:19,
          }).addTo(map);
          mapRef.current = map;

          L.circle([lat,lng], { radius:radiusKm*1000, color:"#16a34a", fillColor:"#16a34a", fillOpacity:0.12, weight:2 }).addTo(map);

          const icon = L.divIcon({
            html:`<div style="width:24px;height:24px;border-radius:50%;background:#16a34a;border:3px solid white;box-shadow:0 3px 10px rgba(22,163,74,.4)"></div>`,
            className:"", iconSize:[24,24], iconAnchor:[12,12],
          });
          L.marker([lat,lng], { icon }).addTo(map)
            .bindPopup(`<b>${PIN_HTML}${label ?? "Item area"}</b><br><small>Approximate location</small>`);
        }

        setMapReady(true);
      } catch {
        setMapReady(true);
      }
    })();

    return () => {
      cancelled = true;
      if (libRef.current?.type === "leaflet" && mapRef.current) mapRef.current.remove();
      mapRef.current = null;
    };
  }, [lat, lng]);

  // Add user location + distance when GPS becomes available
  useEffect(() => {
    if (!mapRef.current || !userCoords || !mapReady) return;
    const lib = libRef.current;
    const uLat = userCoords.lat, uLng = userCoords.lng;
    const km   = haversineKm(uLat, uLng, lat, lng);
    setDistStr(formatDistance(km));

    if (lib?.type === "google") {
      const gm = lib.g;
      new gm.Marker({
        position:{lat:uLat,lng:uLng}, map:mapRef.current,
        icon:{ path:gm.SymbolPath.CIRCLE, scale:8, fillColor:"#3b82f6", fillOpacity:1, strokeColor:"#fff", strokeWeight:3 },
        zIndex:10,
      });
      new gm.Polyline({
        path:[{lat:uLat,lng:uLng},{lat,lng}], map:mapRef.current,
        strokeColor:"#3b82f6", strokeOpacity:0, strokeWeight:2,
        icons:[{ icon:{path:"M 0,-1 0,1", strokeOpacity:0.8, scale:4}, offset:"0", repeat:"16px" }],
      });
      const bounds = new gm.LatLngBounds();
      bounds.extend({lat:uLat,lng:uLng}); bounds.extend({lat,lng});
      mapRef.current.fitBounds(bounds, {top:50,right:50,bottom:50,left:50});
      const listener = mapRef.current.addListener("bounds_changed", () => {
        if ((mapRef.current?.getZoom()??0)>14) mapRef.current?.setZoom(14);
        gm.event.removeListener(listener);
      });
    } else if (lib?.type === "leaflet") {
      const L = lib.L;
      const userIcon = L.divIcon({
        html:`<div style="width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 2px 6px rgba(59,130,246,.5)"></div>`,
        className:"", iconSize:[16,16], iconAnchor:[8,8],
      });
      // Plain HTML string — use CSS style string, not JSX object
      L.marker([uLat,uLng],{icon:userIcon}).addTo(mapRef.current)
        .bindPopup(`<b>${PIN_HTML}Your location</b>`);
      L.polyline([[uLat,uLng],[lat,lng]],{ color:"#3b82f6", weight:2, dashArray:"6 6", opacity:0.7 }).addTo(mapRef.current);
      const bounds = L.latLngBounds([[uLat,uLng],[lat,lng]]);
      mapRef.current.fitBounds(bounds, { padding:[40,40], maxZoom:14 });
    }
  }, [userCoords, mapReady]);

  return (
    <div>
      {distStr && (
        <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"12px 16px", marginBottom:"14px", background:"linear-gradient(135deg,#f0fdf4,#dcfce7)", borderRadius:"14px", border:"1px solid #bbf7d0" }}>
          <div style={{ width:"40px", height:"40px", borderRadius:"12px", background:"#16a34a", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div>
            <p style={{ margin:0, fontSize:"17px", fontWeight:900, color:"#15803d", lineHeight:1.2 }}>{distStr}</p>
            <p style={{ margin:0, fontSize:"11px", color:"#6b7280", marginTop:"2px" }}>straight-line distance from you</p>
          </div>
        </div>
      )}

      {label && (
        <p style={{ margin:"0 0 10px", fontSize:"12px", fontWeight:600, color:"var(--muted)", display:"flex", alignItems:"center", gap:"6px" }}>
          <span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </span>
          <span>{label}</span>
          <span style={{ color:"var(--border)" }}>·</span>
          <span style={{ fontWeight:400, fontSize:"11px" }}>Approximate area shown for privacy</span>
        </p>
      )}

      <div style={{ borderRadius:"16px", overflow:"hidden", border:"1px solid var(--border)", background:"var(--skeleton,#f3f4f6)", position:"relative" }}>
        <div ref={mapDivRef} style={{ height:"280px", width:"100%" }} />
        {!mapReady && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"var(--hover,#f3f4f6)", gap:"10px" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity:.4 }}>
              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
              <line x1="9" y1="3" x2="9" y2="18"/>
              <line x1="15" y1="6" x2="15" y2="21"/>
            </svg>
            <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:600 }}>Loading map…</span>
          </div>
        )}
      </div>

      <div style={{ display:"flex", gap:"16px", marginTop:"10px", flexWrap:"wrap" }}>
        <LegendDot color="#16a34a" label="Item area (approx.)" />
        {distStr
          ? <LegendDot color="#3b82f6" label="Your location" />
          : <p style={{ margin:0, fontSize:"11px", color:"var(--muted)", fontStyle:"italic" }}>Allow location access to see distance</p>}
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color:string; label:string }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"5px" }}>
      <div style={{ width:"10px", height:"10px", borderRadius:"50%", background:color, flexShrink:0 }} />
      <span style={{ fontSize:"11px", color:"var(--muted)", fontWeight:500 }}>{label}</span>
    </div>
  );
}
