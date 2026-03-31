import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/navbar/Navbar";
import AvatarImage from "@/components/AvatarImage";

function timeAgo(date: string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 3600)   return `${Math.floor(s/60)}m ago`;
  if (s < 86400)  return `${Math.floor(s/3600)}h ago`;
  if (s < 604800) return `${Math.floor(s/86400)}d ago`;
  return new Date(date).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
}

const STATUS_CFG: Record<string, {bg:string;color:string;border:string;dot:string}> = {
  available: { bg:"#f0fdf4", color:"#15803d", border:"#bbf7d0", dot:"#22c55e" },
  wanted:    { bg:"#fffbeb", color:"#b45309", border:"#fde68a", dot:"#f59e0b" },
  traded:    { bg:"#f3f4f6", color:"#6b7280", border:"#e5e7eb", dot:"#9ca3af" },
};

export default async function UserProfilePage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const supabase = await createClient();

  // Include `role` so we can detect charity accounts
  const { data: owner, error } = await supabase
    .from("users")
    .select("id, full_name, username, avatar_url, bio, location, rating, total_swaps, is_verified, created_at, role")
    .eq("id", id)
    .single();

  if (error || !owner) notFound();

  // ── Charity accounts have a dedicated profile page — redirect there ────────
  if (owner.role === "charity") {
    redirect(`/charity/${id}`);
  }

  const { data: items } = await supabase
    .from("items")
    .select("*")
    .eq("owner_id", id)
    .order("created_at", { ascending: false });

  const { data: campaigns } = await supabase
    .from("donation_campaigns")
    .select("id, title, status, category, urgency, images, image_url, created_at, items")
    .eq("owner_id", id)
    .order("created_at", { ascending: false });

  const { data: me } = await supabase.auth.getUser();
  const isOwnProfile = me.user?.id === id;

  const name     = owner.full_name ?? owner.username ?? "Swapper";
  const initials = name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  const joined   = owner.created_at
    ? new Date(owner.created_at).toLocaleDateString("en-IN", { month:"long", year:"numeric" })
    : "";

  const available = (items ?? []).filter(i => i.status === "available");
  const traded    = (items ?? []).filter(i => i.status === "traded");

  return (
    <div className="up-page">
      <Navbar />

      <div className="up-container">

        {/* ── Cover + avatar ── */}
        <div className="up-cover">
          <div className="up-cover-deco1" />
          <div className="up-cover-deco2" />
        </div>

        <div className="up-profile-row">
          <AvatarImage src={owner.avatar_url} name={name} size={88} className="up-avatar" />

          <div className="up-profile-info">
            <div className="up-name-row">
              <h1 className="up-name">{name}</h1>
              {owner.is_verified && <span className="up-verified">✓ Verified</span>}
            </div>
            <p className="up-handle">
              @{owner.username ?? "user"}
              {joined ? ` · Joined ${joined}` : ""}
              {owner.location ? ` · ${owner.location}` : ""}
            </p>
          </div>

          {isOwnProfile && (
            <Link href="/profile" className="up-edit-btn">Edit Profile</Link>
          )}
        </div>

        {/* Bio */}
        {owner.bio && <p className="up-bio">{owner.bio}</p>}

        {/* Stats */}
        <div className="up-stats-row">
          {[
            { icon:"pkg", val: (items ?? []).length, lbl:"Total Listed" },
            { icon:"chk", val: available.length,      lbl:"Available" },
            { icon:"swp", val: owner.total_swaps ?? 0, lbl:"Swaps Done" },
            { icon:"str", val: owner.rating ? Number(owner.rating).toFixed(1) : "0.0", lbl:"Rating" },
          ].map(s => (
            <div key={s.lbl} className="up-stat">
              <div className="up-stat-icon">
                {s.icon === "pkg" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>}
                {s.icon === "chk" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                {s.icon === "swp" && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>}
                {s.icon === "str" && <svg width="16" height="16" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>}
              </div>
              <div className="up-stat-val">{s.val}</div>
              <div className="up-stat-lbl">{s.lbl}</div>
            </div>
          ))}
        </div>

        {/* ── Donation Campaigns ── */}
        {(campaigns ?? []).length > 0 && (
          <div className="up-section">
            <div className="up-section-header">
              <h2 className="up-section-title">
                Donation Campaigns
                <span className="up-count">{(campaigns ?? []).length}</span>
              </h2>
            </div>
            <div className="up-grid">
              {(campaigns ?? []).map((camp: any) => {
                const coverImg = camp.images?.[0] ?? camp.image_url;
                const campStatus = {
                  active:    { bg:"#f0fdf4", color:"#15803d", label:"Active" },
                  fulfilled: { bg:"#f3f4f6", color:"#6b7280", label:"Fulfilled" },
                  cancelled: { bg:"#fff1f2", color:"#be123c", label:"Cancelled" },
                } as Record<string, {bg:string;color:string;label:string}>;
                const cs = campStatus[camp.status] ?? campStatus.active;
                return (
                  <Link key={camp.id} href={`/donations/${camp.id}`} className="up-item-link">
                    <div className="up-item-card">
                      <div className="up-item-img">
                        {coverImg
                          ? <img src={coverImg} alt={camp.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                          : <div className="up-item-no-img"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.15}}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>}
                        <span className="up-item-status" style={{ background:cs.bg, color:cs.color }}>
                          {cs.label}
                        </span>
                      </div>
                      <div className="up-item-body">
                        <p className="up-item-cat">{camp.category}</p>
                        <p className="up-item-title">{camp.title}</p>
                        <p className="up-item-time">{camp.items?.length ?? 0} items needed</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Listings grid ── */}
        <div className="up-section">
          <div className="up-section-header">
            <h2 className="up-section-title">
              Listings
              <span className="up-count">{(items ?? []).length}</span>
            </h2>
          </div>

          {(items ?? []).length === 0 ? (
            <div className="up-empty">
              <div className="up-empty-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.2}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>
              <p className="up-empty-title">No listings yet</p>
              <p className="up-empty-sub">This swapper hasn&apos;t listed anything yet.</p>
            </div>
          ) : (
            <div className="up-grid">
              {(items ?? []).map(item => {
                const st = STATUS_CFG[(item.status ?? "available").toLowerCase()] ?? STATUS_CFG.available;
                return (
                  <Link key={item.id} href={`/items/${item.id}`} className="up-item-link">
                    <div className="up-item-card">
                      <div className="up-item-img">
                        {item.images?.[0]
                          ? <img src={item.images[0]} alt={item.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                          : <div className="up-item-no-img"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.15}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>}
                        <span className="up-item-status" style={{ background:st.bg, color:st.color, border:`1px solid ${st.border}` }}>
                          <span style={{ width:"5px", height:"5px", borderRadius:"50%", background:st.dot, display:"inline-block", marginRight:"4px" }} />
                          {item.status}
                        </span>
                      </div>
                      <div className="up-item-body">
                        <p className="up-item-cat">{item.category}</p>
                        <p className="up-item-title">{item.title}</p>
                        <p className="up-item-time">{timeAgo(item.created_at)}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .up-page        { min-height:100vh; background:var(--bg); color:var(--text); }
        .up-container   { max-width:900px; margin:0 auto; padding:0 20px 60px; }
        .up-cover { height:100px; background:linear-gradient(135deg,#052e1a,#166534,#22c55e); border-radius:0 0 24px 24px; position:relative; overflow:hidden; margin:0 -20px; }
        .up-cover-deco1 { position:absolute; top:-60px; right:-60px; width:220px; height:220px; border-radius:50%; background:rgba(255,255,255,.07); }
        .up-cover-deco2 { position:absolute; bottom:-40px; left:8%; width:160px; height:160px; border-radius:50%; background:rgba(255,255,255,.05); }
        .up-profile-row { display:flex; align-items:flex-end; gap:16px; margin-top:20px; margin-bottom:16px; flex-wrap:wrap; }
        .up-avatar { width:88px; height:88px; border-radius:50%; background:linear-gradient(135deg,#16a34a,#166534); display:flex; align-items:center; justify-content:center; font-size:32px; font-weight:900; color:white; border:4px solid var(--bg); box-shadow:0 4px 16px var(--shadow-md); flex-shrink:0; }
        .up-profile-info { flex:1; padding-bottom:4px; }
        .up-name-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px; }
        .up-name  { font-size:22px; font-weight:900; color:var(--text); margin:0; }
        .up-verified { font-size:10px; font-weight:800; color:#15803d; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:100px; padding:2px 8px; }
        .up-handle { font-size:13px; color:var(--muted); margin:0; font-weight:500; }
        .up-bio    { font-size:14px; color:var(--text2); line-height:1.65; margin:0 0 20px; }
        .up-edit-btn { padding:9px 18px; border-radius:100px; border:1.5px solid var(--border); background:var(--card); font-size:13px; font-weight:700; color:var(--text); text-decoration:none; margin-bottom:4px; flex-shrink:0; }
        .up-edit-btn:hover { border-color:var(--brand); color:var(--brand); }
        .up-stats-row { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:32px; }
        .up-stat { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:16px 12px; text-align:center; }
        .up-stat-icon { font-size:22px; margin-bottom:6px; }
        .up-stat-val  { font-size:22px; font-weight:900; color:var(--text); line-height:1; }
        .up-stat-lbl  { font-size:11px; color:var(--muted); margin-top:4px; font-weight:600; }
        .up-section { margin-bottom:32px; }
        .up-section-header { display:flex; align-items:center; gap:10px; margin-bottom:16px; }
        .up-section-title { font-size:18px; font-weight:900; color:var(--text); margin:0; display:flex; align-items:center; gap:10px; }
        .up-count { background:var(--hover); border:1px solid var(--border); border-radius:100px; font-size:12px; font-weight:800; color:var(--muted); padding:2px 10px; }
        .up-empty { text-align:center; padding:60px 20px; background:var(--card); border-radius:20px; border:1px solid var(--border); }
        .up-empty-icon  { font-size:48px; opacity:.3; margin-bottom:12px; }
        .up-empty-title { font-size:16px; font-weight:800; color:var(--text); margin:0 0 6px; }
        .up-empty-sub   { font-size:13px; color:var(--muted); margin:0; }
        .up-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }
        .up-item-link { text-decoration:none; display:block; }
        .up-item-card { background:var(--card); border:1px solid var(--border); border-radius:14px; overflow:hidden; transition:box-shadow .15s, transform .15s; }
        .up-item-card:hover { box-shadow:0 6px 20px var(--shadow-md); transform:translateY(-2px); }
        .up-item-img  { height:160px; background:var(--skeleton); position:relative; overflow:hidden; }
        .up-item-no-img { height:100%; display:flex; align-items:center; justify-content:center; font-size:36px; opacity:.2; }
        .up-item-status { position:absolute; bottom:8px; left:8px; padding:3px 8px; border-radius:100px; font-size:10px; font-weight:700; display:inline-flex; align-items:center; }
        .up-item-body { padding:12px 14px; }
        .up-item-cat  { font-size:10px; font-weight:800; color:var(--brand); text-transform:uppercase; letter-spacing:.6px; margin:0 0 4px; }
        .up-item-title { font-size:13px; font-weight:700; color:var(--text); margin:0 0 6px; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .up-item-time  { font-size:11px; color:var(--muted2); margin:0; font-weight:500; }
        @media (max-width:640px) {
          .up-stats-row { grid-template-columns:repeat(2,1fr); }
          .up-grid { grid-template-columns:repeat(2,1fr); }
          .up-name  { font-size:18px; }
        }
      `}</style>
    </div>
  );
}
