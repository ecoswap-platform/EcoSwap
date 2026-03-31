"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { loadMaps, reverseGeocode, searchPlaces, onGoogleFailed, isGoogleFailed, type MapLib } from "@/lib/googleMaps";

export interface PickedLocation { lat: number; lng: number; label: string; }

interface Props {
  defaultLat?:    number;
  defaultLng?:    number;
  onLocationPick: (loc: PickedLocation) => void;
}

export default function LocationPickerMap({ defaultLat, defaultLng, onLocationPick }: Props) {
  const mapDivRef       = useRef<HTMLDivElement>(null);
  const mapRef          = useRef<any>(null);
  const markerRef       = useRef<any>(null);
  const libRef          = useRef<MapLib | null>(null);
  const searchInputRef  = useRef<HTMLInputElement>(null);

  const [picked,      setPicked]      = useState<PickedLocation | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [gpsLoading,  setGpsLoading]  = useState(false);
  const [query,       setQuery]       = useState("");
  const [suggestions, setSuggestions] = useState<Array<{ lat: number; lng: number; label: string }>>([]);
  const [searching,   setSearching]   = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [mapKey,      setMapKey]      = useState(0); // increment to force re-init with Leaflet

  // ── Place marker (Google or Leaflet) ────────────────────────────────────
  const placeMarker = useCallback(async (lat: number, lng: number) => {
    const lib = libRef.current;
    if (!lib || !mapRef.current) return;
    const label = await reverseGeocode(lat, lng);
    const loc: PickedLocation = { lat, lng, label };
    setPicked(loc);
    onLocationPick(loc);

    if (lib.type === "google") {
      const gm = lib.g;
      markerRef.current?.setMap(null);
      markerRef.current = new gm.Marker({
        position: { lat, lng }, map: mapRef.current, draggable: true,
        animation: gm.Animation.DROP,
        icon: { path: gm.SymbolPath.CIRCLE, scale: 10, fillColor: "#16a34a", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 },
      });
      markerRef.current.addListener("dragend", (e: any) => {
        placeMarker(e.latLng.lat(), e.latLng.lng());
      });
      mapRef.current.panTo({ lat, lng });
    } else {
      // Leaflet
      const L = lib.L;
      if (markerRef.current) markerRef.current.remove();
      const icon = L.divIcon({
        html: `<div style="width:22px;height:22px;border-radius:50%;background:#16a34a;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3)"></div>`,
        className: "", iconAnchor: [11, 11],
      });
      markerRef.current = L.marker([lat, lng], { icon, draggable: true }).addTo(mapRef.current);
      markerRef.current.on("dragend", (e: any) => {
        const p = e.target.getLatLng();
        placeMarker(p.lat, p.lng);
      });
      mapRef.current.setView([lat, lng], 15);
    }
  }, [onLocationPick]);

  // ── Init map ─────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    // Register to reinit with Leaflet if Google fails AFTER initial load
    onGoogleFailed(() => {
      if (!cancelled) setMapKey(k => k + 1);
    });

    (async () => {
      try {
        const lib = await loadMaps();
        if (cancelled || !mapDivRef.current) return;
        libRef.current = lib;

        const centerLat = defaultLat ?? 18.5204;
        const centerLng = defaultLng ?? 73.8567;
        const zoom      = defaultLat ? 14 : 11;

        if (lib.type === "google" && !isGoogleFailed()) {
          const gm  = lib.g;
          const map = new gm.Map(mapDivRef.current, {
            center: { lat: centerLat, lng: centerLng }, zoom,
            mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
            zoomControlOptions: { position: gm.ControlPosition.RIGHT_BOTTOM },
          });
          mapRef.current = map;
          // Always use Nominatim search — no Google Places API key needed
          map.addListener("click", async (e: any) => {
            if (e.latLng) await placeMarker(e.latLng.lat(), e.latLng.lng());
          });
        } else {
          // Leaflet + OSM
          const L = (lib.type === "leaflet" ? lib.L : null) ?? (await loadLeaflet());
          if (cancelled || !mapDivRef.current) return;
          libRef.current = { type: "leaflet", L };
          const map = L.map(mapDivRef.current, { zoomControl: false })
            .setView([centerLat, centerLng], zoom);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
            maxZoom: 19,
          }).addTo(map);
          L.control.zoom({ position: "bottomright" }).addTo(map);
          mapRef.current = map;
          map.on("click", async (e: any) => {
            await placeMarker(e.latlng.lat, e.latlng.lng);
          });
        }

        setLoading(false);
        if (defaultLat && defaultLng) await placeMarker(defaultLat, defaultLng);
      } catch (err: any) {
        if (!cancelled) {
          setError("Map failed to load. You can still type your location manually.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (libRef.current?.type === "leaflet" && mapRef.current) {
        try { mapRef.current.remove(); } catch {}
      }
      mapRef.current = null;
      libRef.current = null;
    };
  }, [mapKey]); // mapKey changes force re-init when Google fails

  // ── Nominatim search (used when Google is unavailable) ──────────────────
  const handleSearch = async () => {
    if (!query.trim()) return;
    setSuggestions([]);
    // Always use Nominatim search regardless of map type - no API key needed
    setSearching(true);
    const results = await searchPlaces(query);
    setSearching(false);
    if (results.length === 0) {
      setError("No results found. Try a different search.");
      return;
    }
    setSuggestions(results);
  };

  // ── GPS ──────────────────────────────────────────────────────────────────
  const handleGps = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async pos => {
        await placeMarker(pos.coords.latitude, pos.coords.longitude);
        setGpsLoading(false);
      },
      () => { setGpsLoading(false); setError("Could not get your location."); }
    );
  };

  async function loadLeaflet() {
    const { loadMaps: lm } = await import("@/lib/googleMaps");
    const lib = await lm();
    return lib.type === "leaflet" ? lib.L : null;
  }

  const isLeaflet = libRef.current?.type === "leaflet" || isGoogleFailed();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {/* Search bar */}
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <input
          ref={searchInputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setSuggestions([]); }}
          onKeyDown={e => e.key === "Enter" && (e.preventDefault(), handleSearch())}
          placeholder="Search area, street, landmark…"
          style={{
            flex: 1, padding: "9px 14px", borderRadius: "12px",
            border: "1.5px solid var(--border)", background: "var(--bg)",
            color: "var(--text)", fontSize: "13px", outline: "none",
          }}
        />
        <button onClick={handleSearch} disabled={searching || !query.trim()}
          style={{ padding: "9px 14px", borderRadius: "12px", border: "none", background: "#16a34a", color: "white", fontSize: "13px", fontWeight: 700, cursor: "pointer", opacity: searching ? .6 : 1, whiteSpace: "nowrap" }}>
          {searching ? "Searching…" : "Search"}
        </button>
        <button onClick={handleGps} disabled={gpsLoading} title="Use my location"
          style={{ padding: "9px 13px", borderRadius: "12px", border: "1.5px solid var(--border)", background: "var(--card)", cursor: "pointer", fontSize: "15px", flexShrink: 0, opacity: gpsLoading ? .6 : 1 }}>
          {gpsLoading ? "..." : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
        )}
        </button>
      </div>

      {/* Suggestion dropdown (Leaflet / Nominatim mode) */}
      {suggestions.length > 0 && (
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.12)" }}>
          {suggestions.map((s, i) => (
            <button key={i} onClick={async () => { setSuggestions([]); setQuery(s.label); await placeMarker(s.lat, s.lng); }}
              style={{ width: "100%", padding: "10px 14px", border: "none", background: "transparent", textAlign: "left", cursor: "pointer", fontSize: "13px", color: "var(--text)", borderBottom: i < suggestions.length - 1 ? "1px solid var(--border)" : "none", display: "block" }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--hover)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{s.label}
            </button>
          ))}
        </div>
      )}

      {/* Map container */}
      <div style={{ position: "relative", borderRadius: "16px", overflow: "hidden", border: "1px solid var(--border)" }}>
        {loading && (
          <div style={{ position: "absolute", inset: 0, zIndex: 10, background: "var(--skeleton)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "10px" }}>
            <div style={{ width: "28px", height: "28px", border: "3px solid #16a34a", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
            <p style={{ color: "var(--muted)", fontSize: "12px", fontWeight: 600, margin: 0 }}>Loading map…</p>
          </div>
        )}
        <div key={mapKey} ref={mapDivRef} style={{ width: "100%", height: "280px" }} />
        {!loading && !picked && (
          <div style={{ position: "absolute", bottom: "12px", left: "50%", transform: "translateX(-50%)", background: "rgba(0,0,0,.7)", color: "white", borderRadius: "100px", padding: "7px 16px", fontSize: "12px", fontWeight: 600, pointerEvents: "none", whiteSpace: "nowrap" }}>
            Tap map or search to set location
          </div>
        )}
      </div>

      {/* Picked location display */}
      {picked && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px", background: "#f0fdf4", borderRadius: "12px", border: "1px solid #bbf7d0" }}>
          <span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></span>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: "13px", fontWeight: 700, color: "#15803d" }}>{picked.label}</p>
            <p style={{ margin: 0, fontSize: "11px", color: "#166534" }}>{picked.lat.toFixed(5)}, {picked.lng.toFixed(5)}</p>
          </div>
          <button onClick={() => { setPicked(null); onLocationPick({ lat: 0, lng: 0, label: "" }); }}
            style={{ padding: "4px 10px", borderRadius: "8px", border: "1px solid #bbf7d0", background: "transparent", color: "#15803d", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}>
            Clear
          </button>
        </div>
      )}

      {error && <p style={{ margin: 0, fontSize: "12px", color: "#ef4444", fontWeight: 600 }}>⚠ {error}</p>}

      <p style={{ margin: 0, fontSize: "11px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "5px" }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"4px"}}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>Only the approximate area is shown — your exact address is never public.
      </p>

      <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
    </div>
  );
}