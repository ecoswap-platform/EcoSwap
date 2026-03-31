export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import Link         from "next/link";
import { createClient } from "@/lib/supabase/server";
import T from "@/components/T";
import MessageButton from "@/components/MessageButton";
import Navbar            from "@/components/navbar/Navbar";
import ImageGallery      from "@/components/items/ImageGallery";
import ShareButton       from "@/components/items/ShareButton";
import SwapOfferPanel    from "@/components/items/SwapOfferPanel";
import { WishlistButton, InterestedButton } from "@/components/items/ItemActions";
import ItemStatusUpdater from "@/components/items/ItemStatusUpdater";
import LocationCard      from "@/components/maps/LocationCard";
import DescriptionCard   from "@/components/items/DescriptionCard";
import ReportItemButton  from "@/components/items/ReportItemButton";

function timeAgo(date: Date | string): string {
  const d = typeof date === "string"
    ? (date.endsWith("Z") || date.includes("+") ? new Date(date) : new Date(date + "Z"))
    : date;
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60)     return "just now";
  if (s < 3600)   return `${Math.floor(s / 60)}m ago`;
  if (s < 86400)  return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
}

// ── Config objects — labelKey added to all types ──────────────────────────────
const STATUS_CFG: Record<string, { bg:string; color:string; border:string; dot:string; label:string; labelKey:string }> = {
  available: { bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0", dot:"#22c55e", labelKey:"badges.available", label:"Available" },
  wanted:    { bg:"#fffbeb", color:"#b45309", border:"#fde68a", dot:"#f59e0b", labelKey:"badges.wanted",    label:"Wanted"    },
  traded:    { bg:"#f3f4f6", color:"#6b7280", border:"#e5e7eb", dot:"#9ca3af", labelKey:"badges.traded",    label:"Traded"    },
};
const CONDITION_CFG: Record<string, { label:string; color:string; labelKey:string }> = {
  "new":      { labelKey:"items.brandNew", label:"Brand New", color:"#15803d" },
  "like-new": { labelKey:"items.likeNew",  label:"Like New",  color:"#0891b2" },
  "good":     { labelKey:"items.good",     label:"Good",      color:"#d97706" },
  "fair":     { labelKey:"items.fair",     label:"Fair",      color:"#9a3412" },
};
const URGENCY_CFG: Record<string, { label:string; color:string; bg:string; labelKey:string }> = {
  high:   { labelKey:"items.highUrgency",   label:"High Urgency",   color:"#be123c", bg:"#fff1f2" },
  medium: { labelKey:"items.mediumUrgency", label:"Medium Urgency", color:"#b45309", bg:"#fffbeb" },
  low:    { labelKey:"items.lowUrgency",    label:"Low Urgency",    color:"#15803d", bg:"#f0fdf4" },
};

export default async function ItemDetailsPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const supabase = await createClient();

  const { data: item, error } = await supabase.from("items").select("*").eq("id", id).single();
  if (error || !item) notFound();

  supabase.from("items").update({ views: (item.views ?? 0) + 1 }).eq("id", id).then(() => {});

  const { data: owner } = await supabase
    .from("users")
    .select("id, full_name, username, avatar_url, location, rating, total_swaps, is_verified")
    .eq("id", item.owner_id).single();

  const { count: activeCount } = await supabase
    .from("items").select("id", { count:"exact", head:true })
    .eq("owner_id", item.owner_id).eq("status", "available");

  const { count: totalSwaps } = await supabase
    .from("swap_requests").select("id", { count:"exact", head:true })
    .eq("status", "completed")
    .or(`from_user_id.eq.${item.owner_id},to_user_id.eq.${item.owner_id}`);

  const { data: similarItems } = await supabase
    .from("items").select("id, title, images, category, status, condition, created_at")
    .eq("category", item.category).eq("status", "available")
    .neq("id", id).limit(6);

  const sty  = STATUS_CFG[(item.status    ?? "available").toLowerCase()] ?? STATUS_CFG.available;
  const cond = CONDITION_CFG[(item.condition ?? "good").toLowerCase()]    ?? CONDITION_CFG.good;
  const urg  = URGENCY_CFG[(item.urgency   ?? "medium").toLowerCase()]    ?? URGENCY_CFG.medium;
  const images: string[] = item.images ?? [];
  const lat = item.latitude  ?? 18.5204;
  const lng = item.longitude ?? 73.8567;
  const lbl = item.location_label ?? (item.latitude ? undefined : "Pune, Maharashtra");

  const ownerName     = owner?.full_name ?? owner?.username ?? "Swapper";
  const ownerInitials = ownerName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="ip-page">
      <Navbar />

      {/* ── Breadcrumb ── */}
      <div className="ip-breadcrumb">
        <div className="ip-wrap">
          <Link href="/items" className="ip-bc-a"><T k="itemDetail.browse"/></Link>
          <span className="ip-bc-sep">›</span>
          <Link href={`/search?q=${item.category}`} className="ip-bc-a" style={{ textTransform:"capitalize" }}>{item.category}</Link>
          <span className="ip-bc-sep">›</span>
          <span className="ip-bc-cur">{item.title}</span>
        </div>
      </div>

      <div className="ip-wrap ip-body">
        <div className="ip-grid">

          {/* ══ COL A: Gallery + Location + Details table ══ */}
          <div className="ip-col-a">
            <ImageGallery images={images} title={item.title} />
            <LocationCard lat={lat} lng={lng} label={lbl} itemTitle={item.title} />

            {/* ── Item details table — explicit rows, no JSX in array literals ── */}
            <div className="ip-section-card">
              <p className="ip-section-lbl"><T k="items.itemDetails"/></p>
              <div className="ip-table">

                <div className="ip-table-row">
                  <span className="ip-table-key"><T k="items.condition"/></span>
                  <span className="ip-table-val" style={{ color:cond.color, fontWeight:700 }}>
                    <T k={cond.labelKey}/>
                  </span>
                </div>

                <div className="ip-table-row">
                  <span className="ip-table-key"><T k="items.urgency"/></span>
                  <span className="ip-table-val" style={{ color:urg.color, fontWeight:700 }}>
                    <T k={urg.labelKey}/>
                  </span>
                </div>

                <div className="ip-table-row">
                  <span className="ip-table-key"><T k="items.listed"/></span>
                  <span className="ip-table-val">{timeAgo(item.created_at)}</span>
                </div>

                {item.location_label && (
                  <div className="ip-table-row">
                    <span className="ip-table-key"><T k="items.location"/></span>
                    <span className="ip-table-val" style={{ display:"inline-flex", alignItems:"center", gap:"3px" }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      {item.location_label}
                    </span>
                  </div>
                )}

                {item.status === "traded" && (
                  <div className="ip-table-row">
                    <span className="ip-table-key"><T k="common.status"/></span>
                    <span className="ip-table-val" style={{ color:"#6b7280", fontWeight:700 }}>
                      <T k="items.alreadyTraded"/>
                    </span>
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* ══ COL B: Scrollable details ══ */}
          <div className="ip-col-b">

            <div className="ip-badges-row">
              <span className="ip-cat-tag">{item.category}</span>
              <span className="ip-status-badge" style={{ background:sty.bg, color:sty.color, border:`1.5px solid ${sty.border}` }}>
                <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:sty.dot, display:"inline-block" }} />
                {sty.label}
              </span>
              {item.urgency === "high" && (
                <span style={{ padding:"3px 9px", borderRadius:"100px", fontSize:"11px", fontWeight:700, background:urg.bg, color:urg.color, letterSpacing:".2px" }}>
                  <T k="badges.urgentBadge"/>
                </span>
              )}
            </div>

            <h1 className="ip-title">{item.title}</h1>

            <div className="ip-stats">
              <span className="ip-stat">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:"var(--muted)"}}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <strong>{item.views ?? 0}</strong>
                <span className="ip-stat-lbl"><T k="items.views"/></span>
              </span>
              <span className="ip-stat-div" />
              <InterestedButton itemId={String(item.id)} initialCount={item.interested ?? 0} />
              <span className="ip-stat-div" />
              <WishlistButton itemId={String(item.id)} />
            </div>

            <DescriptionCard description={item.description} />

            {item.looking_for && (
              <div className="ip-swap-want">
                <p className="ip-swap-want-lbl"><T k="items.lookingToSwap"/></p>
                <p className="ip-swap-want-val">{item.looking_for}</p>
              </div>
            )}

            <SwapOfferPanel targetItemId={String(item.id)} targetItemTitle={item.title} />
            <ShareButton title={item.title} />
            <ItemStatusUpdater itemId={String(item.id)} ownerId={String(item.owner_id)} currentStatus={item.status ?? "available"} />

            <div style={{ display:"flex", justifyContent:"flex-end" }}>
              <ReportItemButton itemId={String(item.id)} itemTitle={item.title} ownerId={String(item.owner_id)} />
            </div>
          </div>

          {/* ══ COL C: Sticky seller sidebar ══ */}
          <div className="ip-col-c">

            <div className="ip-seller-card">
              <Link href={`/users/${owner?.id}`} style={{ textDecoration:"none" }}>
                <div className="ip-seller-header">
                  <div className="ip-seller-avatar">
                    {owner?.avatar_url
                      ? <img src={owner.avatar_url} alt={ownerName} style={{ width:"100%", height:"100%", objectFit:"cover", borderRadius:"50%" }}/>
                      : ownerInitials}
                  </div>
                  <div className="ip-seller-info">
                    <div className="ip-seller-name">
                      {ownerName}
                      {owner?.is_verified && <span className="ip-verified">✓ <T k="profile.verified"/></span>}
                    </div>
                    {owner?.location && (
                      <span className="ip-seller-loc">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"3px"}}>
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                        </svg>
                        {owner.location}
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <div className="ip-seller-stats">
                <div className="ip-seller-stat">
                  <span className="ip-seller-stat-val" style={{display:"flex",alignItems:"center",gap:"3px"}}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                    {owner?.rating ? Number(owner.rating).toFixed(1) : "0.0"}
                  </span>
                  <span className="ip-seller-stat-lbl"><T k="itemDetail.rating"/></span>
                </div>
                <div className="ip-seller-stat-div" />
                <div className="ip-seller-stat">
                  <span className="ip-seller-stat-val">{totalSwaps ?? owner?.total_swaps ?? 0}</span>
                  <span className="ip-seller-stat-lbl"><T k="itemDetail.swapsDone"/></span>
                </div>
                <div className="ip-seller-stat-div" />
                <div className="ip-seller-stat">
                  <span className="ip-seller-stat-val">{activeCount ?? 0}</span>
                  <span className="ip-seller-stat-lbl"><T k="itemDetail.activeListings"/></span>
                </div>
              </div>

              {/* ── Live MessageButton replacing the old disabled button ── */}
              <MessageButton
                targetUserId={String(owner?.id ?? "")}
                targetName={ownerName}
                variant="primary"
                fullWidth={true}
              />
            </div>

            <div className="ip-safety-card">
              <div className="ip-safety-header">
                <div className="ip-safety-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                </div>
                <span className="ip-safety-title"><T k="itemDetail.safetyTips"/></span>
              </div>
              <ul className="ip-safety-list">
                <li><T k="itemDetail.meetPublic"/></li>
                <li><T k="itemDetail.inspectItem"/></li>
                <li><T k="itemDetail.avoidPayments"/></li>
              </ul>
            </div>
          </div>
        </div>

        {/* ════ Similar Items ════ */}
        {(similarItems ?? []).length > 0 && (
          <section className="ip-similar">
            <div className="ip-similar-hdr">
              <div>
                <h2 className="ip-similar-title">Similar {item.category}</h2>
                <p className="ip-similar-sub"><T k="items.similarItemsSub"/></p>
              </div>
              <Link href={`/search?q=${item.category}`} className="ip-view-all">
                <T k="items.browseAll"/> →
              </Link>
            </div>
            <div className="ip-sim-grid">
              {(similarItems ?? []).map(sim => {
                const ss = STATUS_CFG[(sim.status ?? "available").toLowerCase()] ?? STATUS_CFG.available;
                const sc = CONDITION_CFG[(sim.condition ?? "good").toLowerCase()] ?? CONDITION_CFG.good;
                return (
                  <Link key={sim.id} href={`/items/${sim.id}`} className="ip-sim-link">
                    <div className="ip-sim-card">
                      <div className="ip-sim-img">
                        {sim.images?.[0]
                          ? <img src={sim.images[0]} alt={sim.title} className="ip-sim-photo" />
                          : <div className="ip-sim-nophoto">
                              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.15}}>
                                <path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
                                <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                                <line x1="12" y1="22.08" x2="12" y2="12"/>
                              </svg>
                            </div>
                        }
                        <span className="ip-sim-badge" style={{ background:ss.bg, color:ss.color }}>
                          <span style={{ width:"4px", height:"4px", borderRadius:"50%", background:ss.dot, display:"inline-block" }} />
                          {ss.label}
                        </span>
                      </div>
                      <div className="ip-sim-body">
                        <p className="ip-sim-cat">{sim.category}</p>
                        <p className="ip-sim-ttl">{sim.title}</p>
                        <div className="ip-sim-foot">
                          <span style={{ color:sc.color, fontSize:"11px", fontWeight:700 }}>
                            <T k={sc.labelKey}/>
                          </span>
                          <span style={{ color:"var(--muted)", fontSize:"10px" }}>{timeAgo(sim.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes ip-pulse { 0%,100%{opacity:.7} 50%{opacity:.35} }
        .ip-page { min-height:100vh; background:var(--bg); color:var(--text); }
        .ip-wrap { max-width:1280px; margin:0 auto; padding:0 20px; }
        .ip-body { padding-top:28px; padding-bottom:64px; }

        .ip-breadcrumb { background:var(--card); border-bottom:1px solid var(--border); }
        .ip-breadcrumb .ip-wrap { display:flex; align-items:center; gap:6px; font-size:12px; padding:11px 20px; flex-wrap:wrap; }
        .ip-bc-a   { color:var(--muted); text-decoration:none; font-weight:500; }
        .ip-bc-a:hover { color:var(--brand); }
        .ip-bc-sep { color:var(--border); }
        .ip-bc-cur { color:var(--text); font-weight:600; max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

        .ip-grid { display:grid; grid-template-columns:420px 1fr 288px; gap:28px; align-items:start; }
        .ip-col-a { display:flex; flex-direction:column; gap:14px; }
        .ip-col-b { display:flex; flex-direction:column; gap:16px; }
        .ip-col-c { display:flex; flex-direction:column; gap:14px; position:sticky; top:80px; }

        .ip-section-card { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:16px 18px; }
        .ip-section-lbl  { font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:.5px; margin:0 0 10px; }
        .ip-table     { display:flex; flex-direction:column; }
        .ip-table-row { display:flex; justify-content:space-between; align-items:center; padding:9px 0; border-bottom:1px solid var(--border); gap:12px; }
        .ip-table-row:last-child { border-bottom:none; }
        .ip-table-key { font-size:13px; color:var(--muted); font-weight:600; }
        .ip-table-val { font-size:13px; color:var(--text); font-weight:700; text-align:right; }

        .ip-badges-row { display:flex; align-items:center; gap:7px; flex-wrap:wrap; }
        .ip-cat-tag    { font-size:11px; font-weight:900; letter-spacing:.8px; text-transform:uppercase; color:var(--brand); }
        .ip-status-badge { display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:100px; font-size:11px; font-weight:700; }
        .ip-title { font-size:clamp(20px,2.2vw,27px); font-weight:900; color:var(--text); line-height:1.2; margin:0; letter-spacing:-.3px; }

        .ip-stats    { display:flex; align-items:center; gap:12px; flex-wrap:wrap; padding:10px 14px; background:var(--card); border-radius:12px; border:1px solid var(--border); }
        .ip-stat     { display:flex; align-items:center; gap:5px; font-size:12px; color:var(--text); }
        .ip-stat strong { font-weight:800; }
        .ip-stat-lbl { color:var(--muted); font-size:11px; }
        .ip-stat-div { width:1px; height:18px; background:var(--border); flex-shrink:0; }

        .ip-swap-want     { background:linear-gradient(135deg,#f0fdf4,#dcfce7); border:1.5px solid #bbf7d0; border-radius:14px; padding:14px 18px; }
        .ip-swap-want-lbl { font-size:11px; font-weight:800; color:#16a34a; text-transform:uppercase; letter-spacing:.5px; margin:0 0 6px; }
        .ip-swap-want-val { font-size:15px; color:#166534; font-weight:700; margin:0; line-height:1.5; }

        .ip-btn-report { padding:8px 14px; border-radius:10px; border:1px solid var(--border); background:transparent; color:var(--muted); font-size:12px; font-weight:600; cursor:pointer; transition:all .15s; }
        .ip-btn-report:hover { border-color:#fca5a5; color:#dc2626; background:#fff1f2; }

        .ip-seller-card { background:var(--card); border:1px solid var(--border); border-radius:20px; padding:20px; display:flex; flex-direction:column; gap:14px; box-shadow:0 2px 12px rgba(0,0,0,.06); }
        .ip-seller-header { display:flex; align-items:center; gap:12px; }
        .ip-seller-avatar { width:56px; height:56px; border-radius:50%; flex-shrink:0; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:900; color:white; box-shadow:0 2px 8px rgba(22,163,74,.3); overflow:hidden; }
        .ip-seller-name  { font-size:16px; font-weight:800; color:var(--text); display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
        .ip-verified     { font-size:9px; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; border-radius:100px; padding:2px 7px; font-weight:800; }
        .ip-seller-loc   { font-size:12px; color:var(--muted); display:block; margin-top:3px; }
        .ip-seller-stats { display:flex; align-items:center; justify-content:space-between; background:var(--hover,#f9fafb); border-radius:12px; padding:12px 14px; border:1px solid var(--border); }
        .ip-seller-stat  { display:flex; flex-direction:column; align-items:center; gap:2px; flex:1; }
        .ip-seller-stat-val { font-size:15px; font-weight:900; color:var(--text); }
        .ip-seller-stat-lbl { font-size:10px; color:var(--muted); font-weight:600; text-align:center; }
        .ip-seller-stat-div { width:1px; height:32px; background:var(--border); }

        .ip-safety-card { background:var(--card); border:1px solid var(--border); border-radius:20px; padding:18px 20px; }
        .ip-safety-header { display:flex; align-items:center; gap:10px; margin-bottom:12px; }
        .ip-safety-icon   { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .ip-safety-title  { font-size:14px; font-weight:800; color:var(--text); }
        .ip-safety-list   { margin:0; padding:0 0 0 16px; display:flex; flex-direction:column; gap:6px; }
        .ip-safety-list li { font-size:12px; color:var(--muted); line-height:1.5; }

        .ip-similar     { margin-top:48px; }
        .ip-similar-hdr { display:flex; align-items:flex-end; justify-content:space-between; margin-bottom:20px; gap:12px; flex-wrap:wrap; }
        .ip-similar-title { font-size:20px; font-weight:900; color:var(--text); margin:0 0 3px; }
        .ip-similar-sub   { font-size:12px; color:var(--muted); margin:0; }
        .ip-view-all { font-size:12px; font-weight:700; color:var(--brand); text-decoration:none; padding:7px 14px; border-radius:10px; background:var(--brand-bg,#f0fdf4); border:1px solid var(--brand-border,#bbf7d0); white-space:nowrap; flex-shrink:0; }
        .ip-sim-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(175px,1fr)); gap:14px; }
        .ip-sim-link { text-decoration:none; }
        .ip-sim-card { background:var(--card); border:1px solid var(--border); border-radius:16px; overflow:hidden; transition:transform .2s, box-shadow .2s; display:flex; flex-direction:column; height:100%; }
        .ip-sim-link:hover .ip-sim-card  { transform:translateY(-3px); box-shadow:0 8px 24px rgba(0,0,0,.1); }
        .ip-sim-link:hover .ip-sim-photo { transform:scale(1.05); }
        .ip-sim-img    { height:140px; background:var(--skeleton); position:relative; overflow:hidden; flex-shrink:0; }
        .ip-sim-photo  { width:100%; height:100%; object-fit:cover; display:block; transition:transform .3s; }
        .ip-sim-nophoto { height:100%; display:flex; align-items:center; justify-content:center; opacity:.2; }
        .ip-sim-badge  { position:absolute; top:8px; left:8px; padding:3px 8px; border-radius:100px; font-size:10px; font-weight:700; display:inline-flex; align-items:center; gap:4px; }
        .ip-sim-body   { padding:10px 12px; flex:1; display:flex; flex-direction:column; gap:3px; }
        .ip-sim-cat    { font-size:9px; font-weight:900; color:var(--brand); text-transform:uppercase; letter-spacing:.6px; margin:0; }
        .ip-sim-ttl    { font-size:12px; font-weight:700; color:var(--text); margin:0; flex:1; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .ip-sim-foot   { display:flex; justify-content:space-between; align-items:center; margin-top:6px; }

        @media (max-width:1100px) { .ip-grid { grid-template-columns:380px 1fr 260px; gap:20px; } }
        @media (max-width:900px) {
          .ip-grid { grid-template-columns:1fr 1fr; gap:20px; }
          .ip-col-a { grid-column:1; }
          .ip-col-b { grid-column:2; }
          .ip-col-c { grid-column:1 / -1; position:static; flex-direction:row; flex-wrap:wrap; gap:14px; }
          .ip-seller-card { flex:1; min-width:260px; }
          .ip-safety-card { flex:1; min-width:200px; }
        }
        @media (max-width:640px) {
          .ip-grid { grid-template-columns:1fr; }
          .ip-col-a, .ip-col-b, .ip-col-c { grid-column:1; }
          .ip-col-c { flex-direction:column; position:static; }
          .ip-sim-grid { grid-template-columns:repeat(2,1fr); }
        }
      `}} />
    </div>
  );
}