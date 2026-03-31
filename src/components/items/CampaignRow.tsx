"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/providers/language.context";

const URGENCY_CFG: Record<string, { bg:string; color:string; border:string; label:string }> = {
  high:   { bg:"#fff1f2", color:"#be123c", border:"#fecdd3", label:"HIGH" },
  medium: { bg:"#fffbeb", color:"#b45309", border:"#fde68a", label:"MEDIUM" },
  low:    { bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0", label:"LOW" },
};

function timeAgo(d: string) {
  if (!d) return "Recently";
  const parsed = d.endsWith("Z") || d.includes("+") ? new Date(d) : new Date(d + "Z");
  if (isNaN(parsed.getTime())) return "Recently";
  const s = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (s < 0)      return "Just now";
  if (s < 3600)   return "Today";
  if (s < 86400)  return `${Math.floor(s/3600)}h ago`;
  if (s < 604800) return `${Math.floor(s/86400)}d ago`;
  return `${Math.floor(s/604800)}w ago`;
}

export default function CampaignRow() {
  const { t } = useLanguage();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    fetch("/api/donations?limit=8&status=active")
      .then(r => r.json())
      .then(data => { setCampaigns(Array.isArray(data) ? data.slice(0, 8) : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (!loading && campaigns.length === 0) return null;

  return (
    <>
      {/* Section wrapper — matches ItemGrid section style */}
      <section className="cr-section">
        <div className="cr-sec-header">
          <div className="cr-sec-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.85)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
        </div>
          <div>
            <h2 className="cr-sec-title">Donation Campaigns</h2>
            <p className="cr-sec-sub">Community-led drives collecting items for good causes</p>
          </div>
          <Link href="/donations" className="cr-view-all">View all →</Link>
        </div>

        {/* Horizontal scroll row */}
        <div className="cr-scroll">
          {loading
            ? [1,2,3,4].map(i => <div key={i} className="cr-skeleton" />)
            : campaigns.map(camp => {
                const urg      = URGENCY_CFG[camp.urgency] ?? URGENCY_CFG.medium;
                const coverImg = camp.images?.[0] ?? camp.image_url;
                return (
                  <Link key={camp.id} href={`/donations/${camp.id}`} className="cr-link">
                    <div className="cr-card">
                      <div className="cr-img-wrap">
                        {coverImg
                          ? <img src={coverImg} alt={camp.title} className="cr-img" />
                          : <div className="cr-no-img"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.15}}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>}
                        <span className="cr-urg-badge" style={{ background:urg.bg, color:urg.color, border:`1px solid ${urg.border}` }}>
                          {urg.label}
                        </span>
                      </div>
                      <div className="cr-body">
                        <p className="cr-cat">{camp.category}</p>
                        <h3 className="cr-title">{camp.title}</h3>
                        <div className="cr-foot">
                          <span style={{display:"flex",alignItems:"center",gap:"3px"}}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>{camp.items?.length ?? 0} items</span>
                          <span>{timeAgo(camp.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })
          }
        </div>
      </section>

      <style>{`
        /* Section bg matches ItemGrid green section */
        .cr-section {
          background: linear-gradient(135deg, rgba(5,46,26,.72) 0%, rgba(22,101,52,.65) 60%, rgba(34,197,94,.12) 100%);
          border-radius: 20px; padding: 24px 22px; margin: 28px 0;
          border: 1px solid rgba(34,197,94,.15);
        }
        .cr-sec-header {
          display: flex; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap;
        }
        .cr-sec-icon {
          width: 38px; height: 38px; border-radius: 12px;
          background: rgba(255,255,255,.12); display: flex;
          align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0;
        }
        .cr-sec-title { font-size: 17px; font-weight: 900; color: white; margin: 0 0 2px; }
        .cr-sec-sub   { font-size: 12px; color: rgba(255,255,255,.65); margin: 0; }
        .cr-view-all  {
          margin-left: auto; font-size: 12px; font-weight: 700; color: white;
          text-decoration: none; padding: 6px 14px; border-radius: 10px;
          background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.25);
          white-space: nowrap; flex-shrink: 0; transition: background .15s;
        }
        .cr-view-all:hover { background: rgba(255,255,255,.25); }

        /* Scroll row */
        .cr-scroll {
          display: flex; gap: 14px; overflow-x: auto; padding-bottom: 8px;
          scrollbar-width: none; -webkit-overflow-scrolling: touch; scroll-snap-type: x mandatory;
        }
        .cr-scroll::-webkit-scrollbar { display: none; }

        /* Cards */
        .cr-link { text-decoration: none; flex-shrink: 0; width: 210px; scroll-snap-align: start; }
        .cr-card {
          background: var(--card); border: 1px solid var(--border);
          border-radius: 16px; overflow: hidden;
          transition: transform .2s, box-shadow .2s; height: 100%;
        }
        .cr-link:hover .cr-card { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(0,0,0,.2); }
        .cr-img-wrap { height: 140px; position: relative; overflow: hidden; background: var(--skeleton); }
        .cr-img { width:100%; height:100%; object-fit:cover; display:block; transition:transform .35s ease; }
        .cr-link:hover .cr-img { transform: scale(1.07); }
        .cr-no-img { height:100%; display:flex; align-items:center; justify-content:center; font-size:40px; opacity:.2; }
        .cr-urg-badge {
          position: absolute; top: 8px; left: 8px;
          padding: 3px 9px; border-radius: 100px;
          font-size: 10px; font-weight: 700; text-transform: capitalize;
        }
        .cr-body   { padding: 10px 12px; }
        .cr-cat    { font-size: 9px; font-weight: 900; color: var(--brand); text-transform: uppercase; letter-spacing: .6px; margin: 0 0 3px; }
        .cr-title  { font-size: 13px; font-weight: 800; color: var(--text); margin: 0 0 7px; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .cr-foot   { display:flex; justify-content:space-between; font-size:10px; color:var(--muted); }

        .cr-skeleton {
          min-width: 210px; height: 220px; border-radius: 16px;
          background: rgba(255,255,255,.08); flex-shrink: 0;
          animation: crPulse 1.5s ease infinite;
        }
        @keyframes crPulse { 0%,100%{opacity:.7} 50%{opacity:.3} }

        @media (max-width: 500px) {
          .cr-link { width: 180px; }
        }
      `}</style>
    </>
  );
}