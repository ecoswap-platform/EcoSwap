"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar/Navbar";
import T from "@/components/T";
import MessageButton from "@/components/MessageButton";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";

const _supabase = createClient();
import LocationCard from "@/components/maps/LocationCard";

const URGENCY_CFG: Record<string, { label:string; bg:string; color:string; border:string }> = {
  high:   { label:"High Urgency",   bg:"#fff1f2", color:"#be123c", border:"#fecdd3" },
  medium: { label:"Medium Urgency", bg:"#fffbeb", color:"#b45309", border:"#fde68a" },
  low:    { label:"Low Urgency",    bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0" },
};
const STATUS_CFG: Record<string, { label:string; bg:string; color:string; border:string }> = {
  active:    { label:"Active",    bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0" },
  fulfilled: { label:"Fulfilled", bg:"#f3f4f6", color:"#6b7280", border:"#e5e7eb" },
  cancelled: { label:"Cancelled", bg:"#fff1f2", color:"#be123c", border:"#fecdd3" },
};

function timeAgo(d: string) {
  if (!d) return "Recently";
  const parsed = d.endsWith("Z") || d.includes("+") ? new Date(d) : new Date(d + "Z");
  if (isNaN(parsed.getTime())) return "Recently";
  const days = Math.floor((Date.now() - parsed.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30)  return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

type Slide = { type: "image" | "cert"; src: string };

export default function DonationDetailPage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  // ── Use context for auth — reads localStorage instantly, no lock, multi-tab safe
  const { user: ctxUser, authState } = useUserContext();

  const [campaign,   setCampaign]   = useState<any>(null);
  const [userId,     setUserId]     = useState<string | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [notFound,   setNotFound]   = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg,  setActionMsg]  = useState("");
  const [slides,     setSlides]     = useState<Slide[]>([]);
  const [active,     setActive]     = useState(0);
  const [owner,      setOwner]      = useState<any>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasInitRef = useRef(false);

  const startTimer = useCallback((total: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (total <= 1) return;
    timerRef.current = setInterval(() => setActive(p => (p + 1) % total), 5000);
  }, []);

  const goTo = useCallback((i: number, total: number) => {
    setActive(i);
    startTimer(total);
  }, [startTimer]);

  useEffect(() => {
    if (!id) return;
    // Wait while context is resolving (reads localStorage — <10 ms)
    if (authState === "checking") return;
    // Prevent double-invoke
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    let active = true;
    const init = async () => {
      try {
        // userId comes from context — no network call, no lock.
        // Campaign is public so we fetch it unconditionally; auth just tells us
        // whether to show owner controls.
        setUserId(ctxUser?.id ?? null);

        const campaignRes = await _supabase
          .from("donation_campaigns").select("*").eq("id", id).single();

        if (!active) return;
        if (campaignRes.error || !campaignRes.data) {
          setNotFound(true);
          return;
        }

        const data = campaignRes.data;
        setCampaign(data);

        // Fetch owner profile
        if (data.owner_id) {
          try {
            const { data: ownerData } = await _supabase
              .from("users")
              .select("id, full_name, username, avatar_url, location, rating, total_swaps, is_verified, role")
              .eq("id", data.owner_id)
              .single();
            if (active && ownerData) {
              const { count } = await _supabase
                .from("items")
                .select("id", { count: "exact", head: true })
                .eq("owner_id", data.owner_id)
                .eq("status", "available");

              // For charity accounts: fetch real avg_rating from charity_reviews
              // (users.rating stores swap rating which is 0 for charities)
              let charityRating = ownerData.rating;
              if (ownerData.role === "charity") {
                try {
                  const revRes = await fetch(`/api/charity/reviews?charityId=${data.owner_id}`);
                  if (revRes.ok) {
                    const revData = await revRes.json();
                    charityRating = revData.avgRating ?? 0;
                  }
                } catch { /* non-fatal */ }
              }

              setOwner({ ...ownerData, active_listings: count ?? 0, rating: charityRating });
            }
          } catch {}
        }

        const imgs: Slide[] = (data.images?.length ? data.images : data.image_url ? [data.image_url] : [])
          .filter(Boolean).map((src: string) => ({ type: "image" as const, src }));
        const certs: Slide[] = (data.certificates ?? []).filter(Boolean)
          .map((src: string) => ({ type: "cert" as const, src }));
        const all = [...imgs, ...certs];

        if (active) setSlides(all);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [id, authState]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (slides.length > 1) startTimer(slides.length);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [slides.length, startTimer]);

  const updateStatus = async (status: "fulfilled" | "cancelled" | "active") => {
    setActionBusy(true); setActionMsg("");
    try {
      const { data: updated, error } = await _supabase
        .from("donation_campaigns")
        .update({ status })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      setCampaign(updated);
      setActionMsg(`Campaign marked as ${status}.`);
    } catch {
      setActionMsg("Failed to update. Please try again.");
    }
    setActionBusy(false);
  };

  const handleDelete = async () => {
    if (!confirm("Delete this campaign? This cannot be undone.")) return;
    setActionBusy(true);
    const { error } = await _supabase.from("donation_campaigns").delete().eq("id", id);
    if (!error) router.push("/donations");
    else { setActionMsg("Failed to delete."); setActionBusy(false); }
  };

  if (loading) return <EcoSwapLoading />;
  if (notFound) return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <div style={{ maxWidth:"600px", margin:"80px auto", textAlign:"center", padding:"0 20px" }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.2, margin:"0 auto 16px", display:"block"}}>
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", marginBottom:"12px" }}>Campaign not found</p>
        <Link href="/donations" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>← Back to Donations</Link>
      </div>
    </div>
  );

  // Guard: safety timeout may have cleared loading before campaign data arrived.
  // In that case treat as not found rather than crashing on campaign.urgency etc.
  if (!campaign) return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <div style={{ maxWidth:"600px", margin:"80px auto", textAlign:"center", padding:"0 20px" }}>
        <p style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", marginBottom:"12px" }}>Campaign not found</p>
        <Link href="/donations" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>← Back to Donations</Link>
      </div>
    </div>
  );

  const isOwner = userId && campaign && userId === campaign.owner_id;
  const ownerName     = owner?.full_name ?? owner?.username ?? "Organiser";
  const ownerInitials = ownerName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  const urg = URGENCY_CFG[campaign.urgency] ?? URGENCY_CFG.medium;
  const sta = STATUS_CFG[campaign.status]   ?? STATUS_CFG.active;
  const cur = slides[active];
  const total = slides.length;

  const lat = campaign.latitude  ?? 18.5204;
  const lng = campaign.longitude ?? 73.8567;
  const lbl = campaign.location  || "Pune, Maharashtra";

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />

      <div className="dc-wrap">
        {/* Breadcrumb */}
        <div className="dc-breadcrumb">
          <Link href="/donations" className="dc-bc-a">Browse</Link>
          <span className="dc-bc-sep">›</span>
          <Link href="/donations" className="dc-bc-a">Donations</Link>
          <span className="dc-bc-sep">›</span>
          <span className="dc-bc-cur">{campaign.title}</span>
        </div>

        {/* ══ 2-column grid ══ */}
        <div className="dc-grid">

          {/* ─── LEFT: Gallery + Items table + Owner actions ─── */}
          <div className="dc-left">

            {/* Gallery */}
            <div className="dc-gallery">
              <div className="dc-main-img">
                {total === 0 ? (
                  <div style={{ height:"100%", display:"flex", alignItems:"center", justifyContent:"center", opacity:.15 }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
                    </svg>
                  </div>
                ) : cur?.type === "cert" ? (
                  <div style={{ height:"100%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"12px", background:"linear-gradient(135deg,#f0fdf4,#dcfce7)" }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <p style={{ fontSize:"14px", fontWeight:800, color:"#15803d", margin:0 }}>Certificate</p>
                    <a href={cur.src} target="_blank" rel="noopener noreferrer"
                      style={{ padding:"9px 22px", borderRadius:"12px", background:"#16a34a", color:"white", fontWeight:700, fontSize:"13px", textDecoration:"none" }}>
                      View →
                    </a>
                  </div>
                ) : (
                  <img key={`s${active}`} src={cur?.src} alt={campaign.title}
                    style={{ width:"100%", height:"100%", objectFit:"cover", display:"block", animation:"dcFade .3s ease" }} />
                )}

                {total > 1 && (
                  <div style={{ position:"absolute", top:"10px", right:"10px", background:"rgba(0,0,0,.55)", color:"white", fontSize:"11px", fontWeight:700, padding:"3px 9px", borderRadius:"100px", backdropFilter:"blur(4px)" }}>
                    {active + 1} / {total}
                  </div>
                )}

                {total > 1 && (
                  <>
                    <button className="dc-arrow dc-arrow-l" onClick={() => goTo((active - 1 + total) % total, total)}>‹</button>
                    <button className="dc-arrow dc-arrow-r" onClick={() => goTo((active + 1) % total, total)}>›</button>
                  </>
                )}

                {total > 1 && (
                  <div style={{ position:"absolute", bottom:0, left:0, right:0, height:"3px", background:"rgba(255,255,255,.2)" }}>
                    <div style={{ height:"100%", background:"#22c55e", width:`${((active + 1) / total) * 100}%`, transition:"width .3s" }} />
                  </div>
                )}
              </div>

              {total > 1 && (
                <div className="dc-thumbs">
                  {slides.map((sl, i) => (
                    <button key={i} onClick={() => goTo(i, total)} className={`dc-thumb${i === active ? " dc-thumb-active" : ""}`}>
                      {sl.type === "cert"
                        ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        : <img src={sl.src} alt="" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Items Needed table */}
            {campaign.items?.length > 0 && (
              <div className="dc-card">
                <h2 className="dc-card-title">Items Needed</h2>
                <div className="dc-table">
                  <div className="dc-table-hdr">
                    <span>ITEM</span>
                    <span style={{ textAlign:"center" }}>#</span>
                    <span style={{ textAlign:"center" }}>UNIT</span>
                  </div>
                  {campaign.items.map((item: any, i: number) => (
                    <div key={i} className="dc-table-row">
                      <span style={{ fontWeight:700 }}>{item.name}</span>
                      <span style={{ textAlign:"center", color:"var(--muted)" }}>{item.quantity}</span>
                      <span style={{ textAlign:"center", color:"var(--muted)" }}>{item.unit ?? "pcs"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Owner action buttons */}
            {isOwner && (
              <div>
                {actionMsg && (
                  <div style={{ padding:"10px 14px", borderRadius:"12px", background:"#f0fdf4", border:"1px solid #bbf7d0", marginBottom:"12px" }}>
                    <p style={{ margin:0, fontSize:"12px", fontWeight:600, color:"#15803d" }}>{actionMsg}</p>
                  </div>
                )}
                <div style={{ display:"flex", gap:"10px", flexWrap:"wrap" }}>
                  {campaign.status === "active" ? (
                    <>
                      <button onClick={() => updateStatus("fulfilled")} disabled={actionBusy} className="dc-btn-fulfill">
                        Mark as Fulfilled
                      </button>
                      <button onClick={() => updateStatus("cancelled")} disabled={actionBusy} className="dc-btn-cancel">
                        Cancel Campaign
                      </button>
                    </>
                  ) : (
                    <button onClick={() => updateStatus("active")} disabled={actionBusy} className="dc-btn-reactivate">
                      Reactivate
                    </button>
                  )}
                  <button onClick={handleDelete} disabled={actionBusy} className="dc-btn-delete">
                    Delete
                  </button>
                </div>
                <p style={{ fontSize:"11px", color:"var(--muted)", marginTop:"8px" }}>
                  Tap &apos;Mark as Fulfilled&apos; once all needed items have been collected.
                </p>
              </div>
            )}
          </div>

          {/* ─── RIGHT: Info + meta + map + safety ─── */}
          <div className="dc-right">

            {/* Status + Urgency badges */}
            <div style={{ display:"flex", gap:"7px", flexWrap:"wrap", marginBottom:"12px" }}>
              <span className="dc-badge" style={{ background:sta.bg, color:sta.color, border:`1.5px solid ${sta.border}` }}>{sta.label}</span>
              <span className="dc-badge" style={{ background:urg.bg, color:urg.color, border:`1.5px solid ${urg.border}` }}>{urg.label}</span>
            </div>

            {/* Title */}
            <h1 className="dc-title">{campaign.title}</h1>

            {/* Description */}
            {campaign.description && (
              <p className="dc-desc">{campaign.description}</p>
            )}

            {/* Meta row */}
            <div className="dc-meta-row">
              {campaign.location && (
                <span className="dc-meta-chip">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                  </svg>
                  {campaign.location}
                </span>
              )}
              <span className="dc-meta-chip">Posted {timeAgo(campaign.created_at)}</span>
              <span className="dc-meta-chip">
                <strong>{campaign.items?.length ?? 0}</strong>&nbsp;<T k="donations.itemsNeeded"/>
              </span>
            </div>

            {/* Location map */}
            <LocationCard lat={lat} lng={lng} label={lbl} itemTitle={campaign.title} />

            {/* Owner profile card */}
            <div className="dc-owner-card">
              <Link href={owner?.role === "charity" ? `/charity/${campaign.owner_id}` : `/users/${campaign.owner_id}`} style={{ textDecoration:"none" }}>
                <div className="dc-owner-header">
                  <div className="dc-owner-avatar">
                    {owner?.avatar_url
                      ? <img src={owner.avatar_url} alt={ownerName} style={{ width:"100%", height:"100%", objectFit:"cover", borderRadius:"50%" }}/>
                      : ownerInitials}
                  </div>
                  <div className="dc-owner-info">
                    <div className="dc-owner-name">
                      {ownerName}
                      {owner?.role === "charity" ? <span className="dc-owner-verified" style={{background:"#eff6ff",color:"#1d4ed8",borderColor:"#bfdbfe"}}>✓ Verified Org</span> : owner?.is_verified && <span className="dc-owner-verified">✓ Verified</span>}
                    </div>
                    {owner?.location && <span className="dc-owner-loc">{owner.location}</span>}
                  </div>
                </div>
              </Link>

              <div className="dc-owner-stats">
                <div className="dc-owner-stat">
                  <span className="dc-owner-stat-val">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"2px"}}>
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                    {owner?.rating ? Number(owner.rating).toFixed(1) : "0.0"}
                  </span>
                  <span className="dc-owner-stat-lbl"><T k="itemDetail.rating"/></span>
                </div>
                <div className="dc-owner-stat-div" />
                <div className="dc-owner-stat">
                  <span className="dc-owner-stat-val">{owner?.total_swaps ?? 0}</span>
                  <span className="dc-owner-stat-lbl"><T k="itemDetail.swapsDone"/></span>
                </div>
                <div className="dc-owner-stat-div" />
                <div className="dc-owner-stat">
                  <span className="dc-owner-stat-val">{owner?.active_listings ?? 0}</span>
                  <span className="dc-owner-stat-lbl"><T k="itemDetail.activeListings"/></span>
                </div>
              </div>

              {campaign.status === "active" && !isOwner && (
                <Link href={owner?.role === "charity" ? `/charity/${campaign.owner_id}` : `/users/${campaign.owner_id}`} className="dc-owner-btn dc-owner-btn-donate">
                  <T k="donations.iWantToDonate"/>
                </Link>
              )}
              {!isOwner && (
                <MessageButton targetUserId={campaign.owner_id} targetName={ownerName} variant="outline" fullWidth={true} />
              )}
            </div>

            {/* Safety tips */}
            <div className="dc-safety">
              <div className="dc-safety-hdr">
                <div className="dc-safety-icon">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                </div>
                <span className="dc-safety-title"><T k="donations.safetyTips"/></span>
              </div>
              <ul className="dc-safety-list">
                <li><T k="itemDetail.meetPublic"/></li>
                <li><T k="itemDetail.inspectItem"/></li>
                <li><T k="itemDetail.avoidPayments"/></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes spin   { to { transform:rotate(360deg) } }
        @keyframes dcFade { from { opacity:0; transform:scale(1.02) } to { opacity:1; transform:scale(1) } }

        .dc-wrap { max-width:1100px; margin:0 auto; padding:24px 20px 64px; }

        .dc-breadcrumb { display:flex; align-items:center; gap:6px; font-size:12px; margin-bottom:20px; flex-wrap:wrap; }
        .dc-bc-a   { color:var(--muted); text-decoration:none; font-weight:500; }
        .dc-bc-a:hover { color:var(--brand); }
        .dc-bc-sep { color:var(--border); }
        .dc-bc-cur { color:var(--text); font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:240px; }

        .dc-grid { display:grid; grid-template-columns:1fr 1fr; gap:28px; align-items:start; }
        .dc-left { display:flex; flex-direction:column; gap:16px; }

        .dc-gallery { background:var(--card); border-radius:20px; overflow:hidden; border:1px solid var(--border); }
        .dc-main-img { height:320px; position:relative; overflow:hidden; background:var(--skeleton); }
        .dc-arrow { position:absolute; top:50%; transform:translateY(-50%); width:36px; height:36px; border-radius:50%; border:none; background:rgba(255,255,255,.88); color:#1f2937; font-size:20px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,.15); transition:background .15s; z-index:2; }
        .dc-arrow:hover { background:white; }
        .dc-arrow-l { left:10px; }
        .dc-arrow-r { right:10px; }
        .dc-thumbs { display:flex; gap:8px; padding:10px 12px; overflow-x:auto; scrollbar-width:none; border-top:1px solid var(--border); }
        .dc-thumbs::-webkit-scrollbar { display:none; }
        .dc-thumb { width:52px; height:52px; border-radius:10px; overflow:hidden; flex-shrink:0; padding:0; cursor:pointer; border:2px solid var(--border); background:var(--skeleton); display:flex; align-items:center; justify-content:center; transition:border-color .15s, transform .15s; opacity:.7; }
        .dc-thumb-active { border-color:#16a34a !important; transform:scale(1.07); opacity:1; }

        .dc-card { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:18px 20px; }
        .dc-card-title { font-size:16px; font-weight:900; color:var(--text); margin:0 0 14px; }
        .dc-table { display:flex; flex-direction:column; }
        .dc-table-hdr { display:grid; grid-template-columns:1fr 60px 60px; gap:12px; padding-bottom:8px; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); border-bottom:1px solid var(--border); }
        .dc-table-row { display:grid; grid-template-columns:1fr 60px 60px; gap:12px; padding:10px 0; border-bottom:1px solid var(--border); font-size:14px; color:var(--text); }
        .dc-table-row:last-child { border-bottom:none; }

        .dc-btn-fulfill   { padding:11px 18px; border-radius:12px; border:none; background:linear-gradient(135deg,#16a34a,#166534); color:white; font-size:13px; font-weight:800; cursor:pointer; }
        .dc-btn-cancel    { padding:11px 18px; border-radius:12px; border:1.5px solid var(--border); background:var(--hover); color:var(--text); font-size:13px; font-weight:700; cursor:pointer; }
        .dc-btn-reactivate{ padding:11px 18px; border-radius:12px; border:1.5px solid var(--brand); background:var(--brand-bg,#f0fdf4); color:var(--brand); font-size:13px; font-weight:700; cursor:pointer; }
        .dc-btn-delete    { padding:11px 18px; border-radius:12px; border:1.5px solid #fecdd3; background:#fff1f2; color:#dc2626; font-size:13px; font-weight:700; cursor:pointer; }
        .dc-btn-fulfill:disabled,.dc-btn-cancel:disabled,.dc-btn-delete:disabled { opacity:.6; cursor:not-allowed; }

        .dc-right { display:flex; flex-direction:column; gap:16px; position:sticky; top:80px; }
        .dc-badge { padding:4px 12px; border-radius:100px; font-size:11px; font-weight:700; }
        .dc-title { font-size:clamp(18px,2.2vw,24px); font-weight:900; color:var(--text); line-height:1.25; margin:0; }
        .dc-desc  { font-size:14px; color:var(--muted); line-height:1.7; margin:0; }

        .dc-meta-row { display:flex; flex-wrap:wrap; gap:8px; }
        .dc-meta-chip { display:inline-flex; align-items:center; gap:5px; padding:5px 11px; border-radius:100px; background:var(--hover,#f3f4f6); border:1px solid var(--border); font-size:12px; font-weight:600; color:var(--text); }

        .dc-owner-card { background:var(--card); border:1px solid var(--border); border-radius:20px; padding:18px 20px; display:flex; flex-direction:column; gap:14px; box-shadow:0 2px 12px rgba(0,0,0,.06); }
        .dc-owner-header { display:flex; align-items:center; gap:12px; }
        .dc-owner-avatar { width:52px; height:52px; border-radius:50%; flex-shrink:0; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; font-size:19px; font-weight:900; color:white; box-shadow:0 2px 8px rgba(22,163,74,.3); overflow:hidden; }
        .dc-owner-name { font-size:15px; font-weight:800; color:var(--text); display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:2px; }
        .dc-owner-verified { font-size:9px; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; border-radius:100px; padding:2px 6px; font-weight:800; }
        .dc-owner-loc { font-size:12px; color:var(--muted); display:block; }
        .dc-owner-stats { display:flex; align-items:center; justify-content:space-between; background:var(--hover,#f9fafb); border-radius:12px; padding:11px 14px; border:1px solid var(--border); }
        .dc-owner-stat { display:flex; flex-direction:column; align-items:center; gap:2px; flex:1; }
        .dc-owner-stat-val { font-size:14px; font-weight:900; color:var(--text); }
        .dc-owner-stat-lbl { font-size:10px; color:var(--muted); font-weight:600; text-align:center; }
        .dc-owner-stat-div { width:1px; height:28px; background:var(--border); }
        .dc-owner-btn { display:flex; align-items:center; justify-content:center; width:100%; padding:12px; border-radius:14px; background:var(--hover,#f3f4f6); color:var(--text); font-size:14px; font-weight:700; text-decoration:none; border:1.5px solid var(--border); transition:border-color .15s; }
        .dc-owner-btn:hover { border-color:var(--brand); color:var(--brand); }
        .dc-owner-btn-donate { background:linear-gradient(135deg,#16a34a,#166534) !important; color:white !important; border-color:transparent !important; box-shadow:0 4px 14px rgba(22,163,74,.3); gap:8px; }
        .dc-owner-btn-donate:hover { opacity:.88; color:white !important; border-color:transparent !important; }

        .dc-safety { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:16px 18px; }
        .dc-safety-hdr { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
        .dc-safety-icon { width:32px; height:32px; border-radius:10px; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .dc-safety-title { font-size:14px; font-weight:800; color:var(--text); }
        .dc-safety-list { margin:0; padding:0 0 0 16px; display:flex; flex-direction:column; gap:5px; }
        .dc-safety-list li { font-size:12px; color:var(--muted); line-height:1.5; }

        @media (max-width:860px) { .dc-grid { grid-template-columns:1fr; } .dc-right { position:static; } }
        @media (max-width:480px) { .dc-main-img { height:240px; } }
      `}} />
    </div>
  );
}
