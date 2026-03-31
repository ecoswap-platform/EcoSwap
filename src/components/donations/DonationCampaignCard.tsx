"use client";

import Link from "next/link";

interface DonationCampaign {
  id:          string;
  title:       string;
  description: string;
  category:    string;
  urgency:     "low" | "medium" | "high";
  status:      "active" | "fulfilled" | "cancelled";
  location:    string;
  image_url:   string;
  images?:     string[];
  items:       { name: string; quantity: number; unit?: string }[];
  created_at:  string;
}

const URGENCY_CFG = {
  high:   { label:"Urgent",  bg:"#fff1f2", color:"#be123c", border:"#fecdd3", dot:"#ef4444" },
  medium: { label:"Medium",  bg:"#fffbeb", color:"#b45309", border:"#fde68a", dot:"#f59e0b" },
  low:    { label:"Low",     bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0", dot:"#22c55e" },
};

const STATUS_CFG = {
  active:    { label:"Active",    bg:"#f0fdf4", color:"#15803d" },
  fulfilled: { label:"Fulfilled", bg:"#f3f4f6", color:"#6b7280" },
  cancelled: { label:"Cancelled", bg:"#fff1f2", color:"#be123c" },
};

const CATEGORY_EMOJI: Record<string, string> = {
  General:"○", Clothes:"👕", Food:"🥗", Electronics:"💻",
  Books:"📚", Furniture:"🛋️", Toys:"🧸", Medical:"💊",
  Stationery:"✏️", Sports:"⚽", Other:"●",
};

function timeAgo(dateStr: string) {
  const diff  = Date.now() - new Date(dateStr).getTime();
  const days  = Math.floor(diff / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7)  return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export default function DonationCampaignCard({ campaign }: { campaign: DonationCampaign }) {
  const urg    = URGENCY_CFG[campaign.urgency] ?? URGENCY_CFG.medium;
  const sta    = STATUS_CFG[campaign.status]   ?? STATUS_CFG.active;
  const coverImg = campaign.images?.[0] ?? campaign.image_url;
  const itemCount = campaign.items?.length ?? 0;
  const emoji  = CATEGORY_EMOJI[campaign.category] ?? "🤝";

  // First 2 item names as a preview
  const itemPreview = (campaign.items ?? [])
    .slice(0, 2)
    .map(i => i.name)
    .filter(Boolean)
    .join(", ");

  return (
    <Link href={`/donations/${campaign.id}`} style={{ display:"block", height:"100%", textDecoration:"none" }} className="dc-link">
      <div className="dc-card">

        {/* ── Image area ── */}
        <div className="dc-img-wrap">
          {coverImg ? (
            <img src={coverImg} alt={campaign.title} className="dc-img" />
          ) : (
            <div className="dc-img-placeholder">
              <span style={{ fontSize:"44px", opacity:.25 }}>{emoji}</span>
            </div>
          )}

          {/* Urgency badge */}
          <span className="dc-badge dc-badge-tl" style={{ background:urg.bg, color:urg.color, border:`1px solid ${urg.border}` }}>
            <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:urg.dot, display:"inline-block", flexShrink:0 }} />
            {urg.label}
          </span>

          {/* Status badge */}
          {campaign.status !== "active" && (
            <span className="dc-badge dc-badge-tr" style={{ background:sta.bg, color:sta.color }}>
              {sta.label}
            </span>
          )}

          {/* Category pill bottom-left */}
          <span className="dc-category-pill">
            {emoji} {campaign.category}
          </span>
        </div>

        {/* ── Body ── */}
        <div className="dc-body">
          <h3 className="dc-title">{campaign.title}</h3>

          {campaign.description && (
            <p className="dc-desc">{campaign.description}</p>
          )}

          {/* Items needed preview */}
          {itemPreview && (
            <div className="dc-items-row">
              <span className="dc-items-label">Needs:</span>
              <span className="dc-items-val">
                {itemPreview}{itemCount > 2 ? ` +${itemCount - 2} more` : ""}
              </span>
            </div>
          )}

          {/* Footer */}
          <div className="dc-footer">
            <div className="dc-footer-left">
              <span className="dc-chip">{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
              {campaign.location && (
                <span className="dc-chip dc-chip-loc" title={campaign.location}>
                  {campaign.location.split(",")[0]}
                </span>
              )}
            </div>
            <span className="dc-time">{timeAgo(campaign.created_at)}</span>
          </div>
        </div>
      </div>

      <style>{`
        .dc-link { display:block; height:100%; }
        .dc-card {
          position:relative; display:flex; flex-direction:column; height:100%;
          border-radius:20px; overflow:hidden;
          border:1px solid var(--border); background:var(--card);
          box-shadow:0 1px 6px rgba(0,0,0,.06);
          transition:transform .2s ease, box-shadow .2s ease;
        }
        .dc-link:hover .dc-card {
          transform:translateY(-4px);
          box-shadow:0 10px 30px rgba(0,0,0,.12);
        }

        /* Image */
        .dc-img-wrap { position:relative; height:180px; overflow:hidden; background:var(--skeleton,#e5e7eb); flex-shrink:0; }
        @media(max-width:640px){ .dc-img-wrap{height:130px !important;} }
        .dc-img      { width:100%; height:100%; object-fit:cover; transition:transform .35s ease; display:block; }
        .dc-link:hover .dc-img { transform:scale(1.06); }
        .dc-img-placeholder { height:100%; display:flex; align-items:center; justify-content:center; }

        /* Badges */
        .dc-badge {
          position:absolute; z-index:10;
          display:inline-flex; align-items:center; gap:5px;
          padding:3px 10px; border-radius:100px;
          font-size:10px; font-weight:700; letter-spacing:.3px;
        }
        .dc-badge-tl { top:10px; left:10px; }
        .dc-badge-tr { top:10px; right:10px; }
        .dc-category-pill {
          position:absolute; bottom:10px; left:10px; z-index:10;
          background:rgba(0,0,0,.58); color:white;
          backdrop-filter:blur(6px);
          padding:3px 10px; border-radius:100px;
          font-size:10px; font-weight:700;
        }

        /* Body */
        .dc-body   { display:flex; flex-direction:column; flex:1; padding:14px 16px 12px; gap:8px; }
        .dc-title  { font-size:14px; font-weight:800; color:var(--text); line-height:1.35; margin:0;
          display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .dc-desc   { font-size:11px; color:var(--muted); line-height:1.55; margin:0;
          display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

        /* Items row */
        .dc-items-row { display:flex; align-items:baseline; gap:5px; font-size:11px; }
        .dc-items-label { color:var(--muted); font-weight:700; flex-shrink:0; }
        .dc-items-val   { color:var(--text); font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

        /* Footer */
        .dc-footer { display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:auto; padding-top:10px; border-top:1px solid var(--border); }
        .dc-footer-left { display:flex; align-items:center; gap:5px; min-width:0; flex:1; }
        .dc-chip {
          display:inline-flex; align-items:center; gap:3px;
          background:var(--hover,#f3f4f6); border-radius:6px;
          padding:3px 7px; font-size:10px; font-weight:700; color:var(--text);
          white-space:nowrap;
        }
        .dc-chip-loc { max-width:90px; overflow:hidden; text-overflow:ellipsis; }
        .dc-time { font-size:10px; color:var(--muted); white-space:nowrap; flex-shrink:0; }
      `}</style>
    </Link>
  );
}