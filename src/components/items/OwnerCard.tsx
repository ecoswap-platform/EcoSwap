"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";

interface Props {
  owner: {
    id:           string;
    full_name?:   string;
    username?:    string;
    location?:    string;
    is_verified?: boolean;
  } | null;
  ownerTotalCount: number;
}

export default function OwnerCard({ owner, ownerTotalCount }: Props) {
  const name     = owner?.full_name ?? owner?.username ?? "Swapper";
  const initials = name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Link href={`/users/${owner?.id}`} style={{ textDecoration: "none", display: "block" }}>
      <div className="oc-strip">
        <div className="oc-avatar">{initials}</div>
        <div className="oc-info">
          <div className="oc-name">
            {name}
            {owner?.is_verified && <span className="oc-verified">✓</span>}
          </div>
          <div className="oc-sub">
            {owner?.location && (
              <span style={{ display:"flex", alignItems:"center", gap:"3px" }}>
                <MapPin size={11} style={{ flexShrink:0 }} /> {owner.location}
              </span>
            )}
            {owner?.location && <span className="oc-dot">·</span>}
            <span>{ownerTotalCount} listings</span>
          </div>
        </div>
        <span className="oc-arrow">›</span>
      </div>

      <style>{`
        .oc-strip { display:flex; align-items:center; gap:12px; background:var(--card); border:1px solid var(--border); border-radius:14px; padding:12px 16px; cursor:pointer; transition:border-color .15s, box-shadow .15s; }
        .oc-strip:hover { border-color:var(--brand-border,#bbf7d0); box-shadow:0 4px 16px rgba(0,0,0,.08); }
        .oc-avatar { width:40px; height:40px; border-radius:50%; flex-shrink:0; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; font-size:15px; font-weight:900; color:white; }
        .oc-info  { flex:1; min-width:0; }
        .oc-name  { font-size:14px; font-weight:800; color:var(--text); display:flex; align-items:center; gap:6px; }
        .oc-verified { font-size:9px; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; border-radius:100px; padding:1px 5px; font-weight:800; flex-shrink:0; }
        .oc-sub   { font-size:12px; color:var(--muted); display:flex; align-items:center; gap:5px; margin-top:2px; flex-wrap:wrap; }
        .oc-dot   { color:var(--border); }
        .oc-arrow { font-size:20px; color:var(--muted); flex-shrink:0; }
      `}</style>
    </Link>
  );
}
