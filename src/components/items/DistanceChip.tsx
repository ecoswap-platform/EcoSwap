"use client";

import { useUserLocation } from "@/hooks/useUserLocation";
import { haversineKm, formatDistance } from "@/lib/googleMaps";

interface Props {
  lat?:   number | null;
  lng?:   number | null;
  label?: string | null;
}

export default function DistanceChip({ lat, lng, label }: Props) {
  const userCoords = useUserLocation();

  if (userCoords && lat != null && lng != null) {
    const km   = haversineKm(userCoords.lat, userCoords.lng, lat, lng);
    const dist = formatDistance(km);
    return (
      <div className="es-meta-chip" style={{
        background: "linear-gradient(135deg,#f0fdf4,#dcfce7)",
        border: "1px solid #bbf7d0",
        color: "#15803d",
        fontWeight: 700,
      }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{dist}
      </div>
    );
  }

  if (label) {
    return <div className="es-meta-chip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{label}</div>;
  }

  return null;
}