/**
 * useUserLocation — gets the viewer's browser geolocation once per session.
 *
 * - Caches result in a module-level variable so re-renders / page navigations
 *   never trigger a second geolocation request.
 * - Returns { lat, lng } or null if permission denied / unavailable.
 */
"use client";

import { useState, useEffect } from "react";

export interface UserCoords {
  lat: number;
  lng: number;
}

// Module-level cache — survives component re-mounts
let _cached: UserCoords | null = null;
let _requested = false;
let _listeners: Array<(c: UserCoords | null) => void> = [];

function requestLocation() {
  if (_requested) return;
  _requested = true;

  if (!navigator?.geolocation) {
    _listeners.forEach((fn) => fn(null));
    _listeners = [];
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      _cached = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      _listeners.forEach((fn) => fn(_cached));
      _listeners = [];
    },
    () => {
      _listeners.forEach((fn) => fn(null));
      _listeners = [];
    },
    { timeout: 8000, maximumAge: 60_000 }
  );
}

export function useUserLocation(): UserCoords | null {
  const [coords, setCoords] = useState<UserCoords | null>(_cached);

  useEffect(() => {
    if (_cached) { setCoords(_cached); return; }
    _listeners.push(setCoords);
    requestLocation();
    return () => {
      _listeners = _listeners.filter((fn) => fn !== setCoords);
    };
  }, []);

  return coords;
}

/** Haversine distance in km between two lat/lng points. */
export function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R    = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Format km distance into a readable label. */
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