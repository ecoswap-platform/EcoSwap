/**
 * Google Maps loader with automatic Leaflet/OpenStreetMap fallback.
 * Handles BillingNotEnabledMapError, RefererNotAllowedMapError, and all other errors.
 */

let _loadPromise: Promise<MapLib> | null = null;
let _googleFailed = false;
const _failCallbacks: Array<() => void> = [];

export type MapLib =
  | { type: "google"; g: any }
  | { type: "leaflet"; L: any };

/** Register a callback to be called if/when Google Maps fails after load */
export function onGoogleFailed(cb: () => void) {
  _failCallbacks.push(cb);
}

export function isGoogleFailed() { return _googleFailed; }

function markGoogleFailed() {
  if (_googleFailed) return;
  _googleFailed = true;
  _loadPromise  = null;
  if (typeof document !== "undefined") {
    document.querySelectorAll(".gm-err-container, .gm-style-pbt, .gm-err-autocomplete")
      .forEach(el => el.remove());
  }
  _failCallbacks.forEach(cb => { try { cb(); } catch {} });
}

// Global console.error watcher — catches billing errors even after initial load.
// *** FIX: guard with __ecoswap_patched flag so this only runs ONCE ***
// Without the guard, every module re-import patches console.error again,
// creating a chain of wrappers that call each other in a loop. This is what
// caused "Maximum update depth exceeded" on the /items page.
if (typeof window !== "undefined" && !(console.error as any).__ecoswap_patched) {
  const _orig = console.error.bind(console);
  const GOOGLE_ERRORS = [
    "BillingNotEnabledMapError", "ApiNotActivatedMapError",
    "InvalidKeyMapError", "RefererNotAllowedMapError",
    "MapsRequestDenied", "Google Maps JavaScript API error",
  ];
  const patched = (...args: any[]) => {
    const msg = args.join(" ");
    if (GOOGLE_ERRORS.some(e => msg.includes(e))) {
      // Downgrade to warn so Next.js dev overlay never triggers for Maps errors
      console.warn("[EcoSwap Maps] Google Maps unavailable → switching to OpenStreetMap:", msg.split("\n")[0]);
      markGoogleFailed();
      return;
    }
    _orig(...args);
  };
  (patched as any).__ecoswap_patched = true;
  console.error = patched;
}

export async function loadMaps(): Promise<MapLib> {
  if (_googleFailed) {
    const L = await loadLeafletLib();
    return { type: "leaflet", L };
  }
  if (_loadPromise) return _loadPromise;
  _loadPromise = _load();
  return _loadPromise;
}

async function _load(): Promise<MapLib> {
  if (typeof window === "undefined") return { type: "leaflet", L: null };

  if ((window as any).google?.maps && !_googleFailed) {
    return { type: "google", g: (window as any).google.maps };
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    const L = await loadLeafletLib();
    return { type: "leaflet", L };
  }

  try {
    await loadGoogleScript(apiKey);
    if (_googleFailed || !(window as any).google?.maps) {
      throw new Error("Google Maps failed after load");
    }
    return { type: "google", g: (window as any).google.maps };
  } catch {
    markGoogleFailed();
    const L = await loadLeafletLib();
    return { type: "leaflet", L };
  }
}

function loadGoogleScript(apiKey: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 7000);
    const cbName = "__ecoswap_gm_cb";
    (window as any)[cbName] = () => {
      clearTimeout(timer);
      delete (window as any)[cbName];
      setTimeout(() => {
        if (_googleFailed) reject(new Error("Google Maps error after load"));
        else resolve();
      }, 300);
    };
    const s = document.createElement("script");
    s.src  = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=${cbName}`;
    s.async = true;
    s.onerror = () => { clearTimeout(timer); reject(new Error("Script load failed")); };
    document.head.appendChild(s);
  });
}

async function loadLeafletLib(): Promise<any> {
  if (typeof window === "undefined") return null;
  if ((window as any).L) return (window as any).L;

  if (!document.getElementById("leaflet-css")) {
    const link = Object.assign(document.createElement("link"), {
      id: "leaflet-css", rel: "stylesheet",
      href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
    });
    document.head.appendChild(link);
  }

  await new Promise<void>((res, rej) => {
    if ((window as any).L) { res(); return; }
    const s = Object.assign(document.createElement("script"), {
      src: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
      onload: res, onerror: rej,
    });
    document.head.appendChild(s);
  });

  const L = (window as any).L;
  if (L?.Icon?.Default?.prototype) {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  }
  return L;
}

/** Reverse geocode — Google first, Nominatim fallback */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (apiKey && !_googleFailed) {
    try {
      const res  = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}&result_type=street_address|route|neighborhood|sublocality|locality`);
      const data = await res.json();
      if (data.status === "OK" && data.results[0]) {
        const comps = data.results[0].address_components as any[];
        const get = (t: string) => comps.find((c:any) => c.types.includes(t))?.long_name ?? "";
        const parts = [
          get("street_number") && get("route") ? `${get("street_number")} ${get("route")}` : get("route"),
          get("sublocality_level_1") || get("neighborhood") || get("locality"),
          get("administrative_area_level_2") || get("administrative_area_level_1"),
        ].filter(Boolean);
        return parts.join(", ") || data.results[0].formatted_address;
      }
    } catch {}
  }
  try {
    const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`, { headers: { "Accept-Language": "en" } });
    const data = await res.json();
    const a    = data.address ?? {};
    const parts = [
      a.house_number && a.road ? `${a.house_number} ${a.road}` : a.road,
      a.neighbourhood || a.suburb || a.quarter,
      a.city || a.town || a.village || a.county,
    ].filter(Boolean);
    return parts.join(", ") || data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {}
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

/** Forward geocode via Nominatim */
export async function searchPlaces(query: string): Promise<Array<{ lat: number; lng: number; label: string; display: string }>> {
  try {
    const res  = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=6`, { headers: { "Accept-Language": "en" } });
    const data = await res.json();
    return (data as any[]).map(r => ({
      lat:     parseFloat(r.lat),
      lng:     parseFloat(r.lon),
      label:   r.display_name.split(",").slice(0, 3).join(", "),
      display: r.display_name,
    }));
  } catch { return []; }
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371, dLat = ((lat2-lat1)*Math.PI)/180, dLng = ((lng2-lng1)*Math.PI)/180;
  const a = Math.sin(dLat/2)**2 + Math.cos((lat1*Math.PI)/180)*Math.cos((lat2*Math.PI)/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

export function formatDistance(km: number): string {
  if (km < 1)   return "< 1 km";
  if (km < 2)   return "< 2 km";
  if (km < 5)   return "< 5 km";
  if (km < 10)  return "< 10 km";
  if (km < 20)  return "< 20 km";
  if (km < 30)  return "< 30 km";
  if (km < 50)  return "< 50 km";
  if (km < 100) return "< 100 km";
  return `${Math.round(km)} km`;
}
