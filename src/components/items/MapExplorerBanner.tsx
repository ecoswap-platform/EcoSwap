"use client";
/**
 * MapExplorerBanner — hero slide that shows local items on an interactive map.
 *
 * Features:
 *  ✅ OpenStreetMap (free, no API key) via Leaflet
 *  ✅ 4 free map styles: Standard, Satellite (ESRI), Dark (CartoDB), Topo (OpenTopo)
 *  ✅ 3D-style floating item pins with real images
 *  ✅ Range slider 1–100km
 *  ✅ Click pin → open item detail page
 *  ✅ Items cached in module-level variable — NO repeated DB fetches on re-mount
 *  ✅ Works without any Google Maps / billing
 */

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useUserLocation, haversineKm } from "@/hooks/useUserLocation";

// ── Types ─────────────────────────────────────────────────────────────────────
interface MapItem {
  id: string; title: string; category: string;
  images: string[]; urgency: string;
  latitude: number | null; longitude: number | null;
  location_label: string | null; status: string;
}

// ── Module-level cache (survives re-mounts, cleared after 10min) ──────────────
let _itemCache: MapItem[] | null = null;
let _cacheTime = 0;
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

// ── Map tile layers (all 100% free) ──────────────────────────────────────────
const MAP_STYLES = [
  {
    id: "standard", label: "Standard",
    icon: "🗺️",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attr: "© OpenStreetMap contributors",
    maxZoom: 19,
  },
  {
    id: "satellite", label: "Satellite",
    icon: "🛰️",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr: "© Esri — Earthstar Geographics",
    maxZoom: 18,
  },
  {
    id: "dark", label: "Dark",
    icon: "🌙",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attr: "© OpenStreetMap contributors © CARTO",
    maxZoom: 19,
  },
  {
    id: "topo", label: "Terrain",
    icon: "⛰️",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attr: "© OpenTopoMap contributors",
    maxZoom: 17,
  },
];

const URGENCY_RING: Record<string, string> = {
  high:   "#ef4444",
  medium: "#f59e0b",
  low:    "#22c55e",
};

const CATEGORY_EMOJI: Record<string, string> = {
  Electronics: "💻", Clothes: "👕", Books: "📚", Furniture: "🛋️",
  Food: "🍎", Vehicles: "🚗", Kitchen: "🍳", Tools: "🔧",
  Medical: "💊", Sports: "⚽", Toys: "🎮", Others: "📦", General: "📦",
};

export default function MapExplorerBanner() {
  const coords = useUserLocation();
  const mapRef    = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<any>(null);    // L (Leaflet)
  const mapObjRef  = useRef<any>(null);    // map instance
  const tileRef    = useRef<any>(null);    // current tile layer
  const markersRef = useRef<any[]>([]);    // current marker instances

  const [items,       setItems]       = useState<MapItem[]>([]);
  const [filtered,    setFiltered]    = useState<MapItem[]>([]);
  const [rangeKm,     setRangeKm]     = useState(50);
  const [styleIdx,    setStyleIdx]    = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [hovered,     setHovered]     = useState<string | null>(null);
  const [selected,    setSelected]    = useState<MapItem | null>(null);
  const [mapReady,    setMapReady]    = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [dragPos, setDragPos] = useState({ rangeOpen: false });

  // ── Fetch items (with module-level cache) ──────────────────────────────────
  useEffect(() => {
    const now = Date.now();
    if (_itemCache && now - _cacheTime < CACHE_TTL) {
      setItems(_itemCache);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch("/api/items?limit=200&status=available")
      .then(r => r.json())
      .then((data: MapItem[]) => {
        const withCoords = (Array.isArray(data) ? data : [])
          .filter(i => i.latitude && i.longitude);
        _itemCache = withCoords;
        _cacheTime = Date.now();
        setItems(withCoords);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  // ── Filter by range ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!items.length) { setFiltered([]); return; }
    if (!coords) { setFiltered(items.slice(0, 60)); return; }
    const nearby = items.filter(it =>
      it.latitude && it.longitude &&
      haversineKm(coords.lat, coords.lng, it.latitude!, it.longitude!) <= rangeKm
    );
    setFiltered(nearby.slice(0, 80)); // cap at 80 pins for performance
  }, [items, coords, rangeKm]);

  // ── Init Leaflet ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || mapObjRef.current) return;

    import("leaflet").then(L => {
      // Fix default icon path (webpack strips it)
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      leafletRef.current = L;

      // Center: user coords or Pune fallback
      const center: [number, number] = coords
        ? [coords.lat, coords.lng]
        : [18.5204, 73.8567];

      const map = L.map(mapRef.current!, {
        center,
        zoom:           12,
        zoomControl:    false,
        attributionControl: true,
      });

      // Add zoom control top-right
      L.control.zoom({ position: "topright" }).addTo(map);

      // Default tile layer
      const style = MAP_STYLES[styleIdx];
      tileRef.current = L.tileLayer(style.url, {
        attribution: style.attr,
        maxZoom:     style.maxZoom,
      }).addTo(map);

      // User location marker
      if (coords) {
        const userIcon = L.divIcon({
          className: "",
          html: `<div style="
            width:22px;height:22px;border-radius:50%;
            background:linear-gradient(135deg,#16a34a,#166534);
            border:3px solid white;
            box-shadow:0 0 0 4px rgba(22,163,74,.3),0 3px 10px rgba(0,0,0,.3);
          "></div>`,
          iconSize:   [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker([coords.lat, coords.lng], { icon: userIcon, zIndexOffset: 9999 })
          .addTo(map)
          .bindTooltip("📍 You are here", { permanent: false, direction: "top" });
      }

      mapObjRef.current = map;
      setMapReady(true);
    });

    return () => {
      mapObjRef.current?.remove();
      mapObjRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Swap tile layer on style change ───────────────────────────────────────
  useEffect(() => {
    const L   = leafletRef.current;
    const map = mapObjRef.current;
    if (!L || !map) return;
    tileRef.current?.remove();
    const style = MAP_STYLES[styleIdx];
    tileRef.current = L.tileLayer(style.url, {
      attribution: style.attr,
      maxZoom:     style.maxZoom,
    }).addTo(map);
  }, [styleIdx]);

  // ── Render markers whenever filtered items change ─────────────────────────
  useEffect(() => {
    const L   = leafletRef.current;
    const map = mapObjRef.current;
    if (!L || !map || !mapReady) return;

    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    filtered.forEach(item => {
      if (!item.latitude || !item.longitude) return;

      const img     = item.images?.[0];
      const emoji   = CATEGORY_EMOJI[item.category] ?? "📦";
      const ring    = URGENCY_RING[item.urgency] ?? "#22c55e";
      const dist    = coords
        ? Math.round(haversineKm(coords.lat, coords.lng, item.latitude, item.longitude))
        : null;

      // 3D floating card pin
      const html = `
        <div class="map-pin-wrapper" title="${item.title}">
          <div class="map-pin-card">
            <div class="map-pin-img" style="border-color:${ring}">
              ${img
                ? `<img src="${img}" alt="${item.title}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;display:block"/>`
                : `<span style="font-size:22px;line-height:44px;display:block;text-align:center">${emoji}</span>`
              }
            </div>
            <div class="map-pin-tail" style="--ring:${ring}"></div>
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: "",
        html,
        iconSize:   [52, 66],
        iconAnchor: [26, 66],
        popupAnchor:[0, -70],
      });

      const marker = L.marker([item.latitude, item.longitude], {
        icon, riseOnHover: true,
      });

      // Rich popup
      const popupHtml = `
        <div style="
          width:180px;font-family:-apple-system,Arial,sans-serif;
          padding:4px;cursor:pointer;
        " onclick="window.location.href='/items/${item.id}'">
          ${img ? `<img src="${img}" style="width:100%;height:90px;object-fit:cover;border-radius:10px;margin-bottom:8px;display:block"/>` : ""}
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-bottom:3px;line-height:1.3">${item.title}</div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
            <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:100px;background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0">${item.category}</span>
            <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:100px;background:${ring}18;color:${ring};border:1px solid ${ring}44;text-transform:capitalize">${item.urgency}</span>
          </div>
          ${dist !== null ? `<div style="font-size:11px;color:#64748b;font-weight:600">📍 ${dist < 1 ? "< 1" : dist} km away</div>` : ""}
          <div style="margin-top:8px;padding:7px 12px;background:linear-gradient(135deg,#16a34a,#166534);color:white;border-radius:10px;font-size:12px;font-weight:800;text-align:center">
            View Item →
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 200, className: "map-item-popup" });
      marker.addTo(map);
      markersRef.current.push(marker);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, mapReady]);

  // ── Pan map to user coords when they arrive ────────────────────────────────
  useEffect(() => {
    if (coords && mapObjRef.current) {
      mapObjRef.current.setView([coords.lat, coords.lng], 12, { animate: true });
    }
  }, [coords]);

  const currentStyle = MAP_STYLES[styleIdx];

  return (
    <>
      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />

      <style dangerouslySetInnerHTML={{ __html: `
        /* ── Map banner container ── */
        .meb-root {
          position: relative;
          height: clamp(380px, 58vw, 540px);
          overflow: hidden;
          background: #0d1117;
        }

        /* ── Map fill ── */
        .meb-map {
          position: absolute;
          inset: 0;
          z-index: 1;
        }

        /* ── Gradient overlay (bottom, for legibility) ── */
        .meb-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(to top, rgba(0,0,0,.65) 0%, transparent 45%),
            linear-gradient(to right, rgba(0,0,0,.35) 0%, transparent 40%);
          z-index: 2;
          pointer-events: none;
        }

        /* ── Title block (bottom-left) ── */
        .meb-title-block {
          position: absolute;
          bottom: 52px;
          left: 20px;
          z-index: 10;
          pointer-events: none;
        }
        .meb-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 100px;
          background: rgba(22,163,74,.85);
          border: 1px solid rgba(134,239,172,.5);
          font-size: 11px;
          font-weight: 800;
          color: white;
          letter-spacing: .5px;
          margin-bottom: 8px;
          backdrop-filter: blur(6px);
        }
        .meb-badge-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: #86efac;
          animation: mebPing 1.5s ease-in-out infinite;
        }
        .meb-title {
          font-size: clamp(20px, 3.5vw, 32px);
          font-weight: 900;
          color: white;
          line-height: 1.1;
          margin: 0 0 4px;
          letter-spacing: -.5px;
          text-shadow: 0 2px 12px rgba(0,0,0,.5);
        }
        .meb-sub {
          font-size: 13px;
          color: rgba(255,255,255,.75);
          margin: 0;
          font-weight: 600;
        }
        @media(max-width:480px) {
          .meb-title-block { bottom: 68px; }
        }

        /* ── Range control (top-left) ── */
        .meb-range-panel {
          position: absolute;
          top: 14px;
          left: 14px;
          z-index: 20;
          background: rgba(15,23,42,.88);
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 14px;
          padding: 10px 14px;
          backdrop-filter: blur(12px);
          min-width: 200px;
          box-shadow: 0 4px 20px rgba(0,0,0,.4);
        }
        .meb-range-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .meb-range-label {
          font-size: 11px;
          font-weight: 800;
          color: rgba(255,255,255,.75);
          letter-spacing: .5px;
          text-transform: uppercase;
        }
        .meb-range-val {
          font-size: 13px;
          font-weight: 900;
          color: #86efac;
        }
        .meb-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 4px;
          border-radius: 2px;
          background: rgba(255,255,255,.15);
          outline: none;
          cursor: pointer;
        }
        .meb-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 16px; height: 16px;
          border-radius: 50%;
          background: linear-gradient(135deg,#22c55e,#16a34a);
          cursor: pointer;
          box-shadow: 0 0 0 3px rgba(34,197,94,.3);
          border: 2px solid white;
        }
        .meb-item-count {
          font-size: 10px;
          color: rgba(255,255,255,.5);
          margin-top: 6px;
          font-weight: 600;
        }

        /* ── Map style switcher (top-right offset for zoom ctrl) ── */
        .meb-style-wrap {
          position: absolute;
          top: 14px;
          right: 56px;
          z-index: 20;
        }
        .meb-style-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,.18);
          background: rgba(15,23,42,.88);
          color: white;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          backdrop-filter: blur(12px);
          box-shadow: 0 4px 16px rgba(0,0,0,.35);
          transition: background .15s;
        }
        .meb-style-btn:hover { background: rgba(30,41,59,.95); }
        .meb-style-menu {
          position: absolute;
          top: 44px;
          right: 0;
          background: rgba(15,23,42,.96);
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0,0,0,.5);
          backdrop-filter: blur(12px);
          min-width: 140px;
          animation: mebSlideDown .18s ease;
        }
        .meb-style-opt {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 14px;
          font-size: 12px;
          font-weight: 700;
          color: rgba(255,255,255,.85);
          cursor: pointer;
          border: none;
          background: transparent;
          width: 100%;
          text-align: left;
          transition: background .12s;
        }
        .meb-style-opt:hover  { background: rgba(255,255,255,.08); }
        .meb-style-opt.active { background: rgba(22,163,74,.25); color: #86efac; }



        /* ── Loading overlay ── */
        .meb-loading {
          position: absolute;
          inset: 0;
          z-index: 30;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0,0,0,.5);
          backdrop-filter: blur(4px);
        }
        .meb-spinner {
          width: 36px; height: 36px;
          border-radius: 50%;
          border: 3px solid rgba(255,255,255,.2);
          border-top-color: #22c55e;
          animation: mebSpin .8s linear infinite;
        }

        /* ── 3D Pin styles ── */
        .map-pin-wrapper {
          position: relative;
          filter: drop-shadow(0 6px 12px rgba(0,0,0,.45));
          transition: filter .15s, transform .15s;
        }
        .map-pin-wrapper:hover {
          filter: drop-shadow(0 10px 20px rgba(0,0,0,.6));
          transform: translateY(-3px) scale(1.08);
        }
        .map-pin-card {
          position: relative;
          width: 50px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .map-pin-img {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          border: 3px solid #22c55e;
          overflow: hidden;
          background: #0f172a;
          box-shadow:
            0 4px 12px rgba(0,0,0,.5),
            0 0 0 1px rgba(255,255,255,.15),
            inset 0 1px 0 rgba(255,255,255,.2);
          position: relative;
        }
        .map-pin-img::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 9px;
          background: linear-gradient(145deg, rgba(255,255,255,.15) 0%, transparent 60%);
          pointer-events: none;
        }
        .map-pin-tail {
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-top: 14px solid var(--ring, #22c55e);
          margin-top: -2px;
          filter: drop-shadow(0 3px 4px rgba(0,0,0,.3));
        }

        /* ── Popup overrides ── */
        .map-item-popup .leaflet-popup-content-wrapper {
          border-radius: 14px !important;
          padding: 0 !important;
          box-shadow: 0 12px 40px rgba(0,0,0,.3) !important;
          border: 1px solid rgba(0,0,0,.08) !important;
          overflow: hidden !important;
        }
        .map-item-popup .leaflet-popup-content {
          margin: 12px !important;
        }
        .map-item-popup .leaflet-popup-tip-container {
          margin-top: -1px;
        }

        /* ── Leaflet zoom control ── */
        .leaflet-control-zoom a {
          background: rgba(15,23,42,.9) !important;
          color: white !important;
          border-color: rgba(255,255,255,.15) !important;
          backdrop-filter: blur(8px);
        }
        .leaflet-control-zoom a:hover {
          background: rgba(30,41,59,.95) !important;
        }

        /* ── Animations ── */
        @keyframes mebPing {
          0%,100% { opacity:1; transform:scale(1); }
          50%      { opacity:.5; transform:scale(1.4); }
        }
        @keyframes mebSpin { to { transform:rotate(360deg); } }
        @keyframes mebSlideDown {
          from { opacity:0; transform:translateY(-6px); }
          to   { opacity:1; transform:translateY(0); }
        }
      
        @media (max-width: 640px) {
          .meb-root { height: 580px !important; }
          .meb-title-block { bottom: 68px; }
          .meb-range-panel { min-width: 160px; padding: 8px 11px; }
          .meb-style-wrap  { right: 48px; }
        }
      `}} />

      <div className="meb-root">
        {/* Map container */}
        <div ref={mapRef} className="meb-map" />

        {/* Gradient overlay */}
        <div className="meb-overlay" />

        {/* Loading state */}
        {loading && (
          <div className="meb-loading">
            <div className="meb-spinner" />
          </div>
        )}

        {/* Range filter panel */}
        <div className="meb-range-panel">
          <div className="meb-range-header">
            <span className="meb-range-label">📍 Explore Range</span>
            <span className="meb-range-val">{rangeKm} km</span>
          </div>
          <input
            type="range" min={1} max={100} step={1}
            value={rangeKm}
            onChange={e => setRangeKm(Number(e.target.value))}
            className="meb-slider"
          />
          <div className="meb-item-count">
            {loading
              ? "Loading items…"
              : coords
                ? `${filtered.length} item${filtered.length !== 1 ? "s" : ""} within ${rangeKm} km`
                : `${filtered.length} items shown · Allow location for nearby filter`
            }
          </div>
        </div>

        {/* Map style switcher */}
        <div className="meb-style-wrap">
          <button
            className="meb-style-btn"
            onClick={() => setShowStyleMenu(s => !s)}
          >
            {currentStyle.icon} {currentStyle.label}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          {showStyleMenu && (
            <div className="meb-style-menu" onMouseLeave={() => setShowStyleMenu(false)}>
              {MAP_STYLES.map((s, i) => (
                <button
                  key={s.id}
                  className={`meb-style-opt${i === styleIdx ? " active" : ""}`}
                  onClick={() => { setStyleIdx(i); setShowStyleMenu(false); }}
                >
                  {s.icon} {s.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Title block */}
        <div className="meb-title-block">
          <div className="meb-badge">
            <span className="meb-badge-dot" />
            LIVE NEAR YOU
          </div>
          <h2 className="meb-title">
            Explore Nearby Items
          </h2>
          <p className="meb-sub">Tap any pin to view the listing</p>
        </div>


      </div>
    </>
  );
}
