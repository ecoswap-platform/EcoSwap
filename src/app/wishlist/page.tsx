import { createClient } from "@/lib/supabase/server";
import { redirect }     from "next/navigation";
import Link             from "next/link";
import Navbar           from "@/components/navbar/Navbar";

export default async function WishlistPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/wishlist");

  const { data: wishlistItems } = await supabase
    .from("wishlists")
    .select(`
      id,
      created_at,
      items (
        id, title, description, category, images, status,
        condition, urgency, distance, interested, views, created_at, owner_id
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const items = (wishlistItems ?? [])
    .map(w => w.items)
    .filter(Boolean) as any[];

  const STATUS_COLOR: Record<string, string> = {
    available: "#22c55e", wanted: "#f59e0b", traded: "#9ca3af",
  };

  return (
    <div className="wl-page">
      <Navbar />

      <div className="wl-container">
        {/* Header */}
        <div className="wl-header">
          <div>
            <h1 className="wl-title">
              {/* Lucide Heart inline SVG — no emoji */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              My Wishlist
              <span className="wl-count">{items.length}</span>
            </h1>
            <p className="wl-sub">Items you've saved for later</p>
          </div>
          <Link href="/items" className="wl-browse-btn">Browse More →</Link>
        </div>

        {items.length === 0 ? (
          <div className="wl-empty">
            <div className="wl-empty-icon">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity:.25 }}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <h2 className="wl-empty-title">Your wishlist is empty</h2>
            <p className="wl-empty-sub">Save items you're interested in by clicking the heart icon on any listing.</p>
            <Link href="/items" className="wl-empty-btn">Browse Items</Link>
          </div>
        ) : (
          <div className="wl-grid">
            {items.map(item => {
              const dotColor = STATUS_COLOR[(item.status ?? "available").toLowerCase()] ?? "#22c55e";
              return (
                <Link key={item.id} href={`/items/${item.id}`} className="wl-item-link">
                  <div className="wl-item">
                    <div className="wl-item-img">
                      {item.images?.[0]
                        ? <img src={item.images[0]} alt={item.title} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                        : <div className="wl-item-no-img">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity:.2 }}>
                              <path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                              <polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
                            </svg>
                          </div>}
                      <span className="wl-item-status-dot" style={{ background: dotColor }} />
                    </div>
                    <div className="wl-item-body">
                      <p className="wl-item-cat">{item.category}</p>
                      <p className="wl-item-title">{item.title}</p>
                      <div className="wl-item-meta">
                        {item.distance != null && (
                          <span style={{ display:"flex", alignItems:"center", gap:"3px" }}>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            {item.distance} km
                          </span>
                        )}
                        <span style={{ display:"flex", alignItems:"center", gap:"3px" }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                          {item.interested ?? 0}
                        </span>
                        <span className="wl-item-status" style={{ color: dotColor }}>● {item.status}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .wl-page      { min-height:100vh; background:var(--bg); color:var(--text); }
        .wl-container { max-width:1000px; margin:0 auto; padding:32px 20px 60px; }

        .wl-header    { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:28px; }
        .wl-title     { font-size:24px; font-weight:900; color:var(--text); margin:0 0 4px; display:flex; align-items:center; gap:10px; }
        .wl-count     { background:var(--hover); border:1px solid var(--border); border-radius:100px; font-size:13px; font-weight:800; color:var(--muted); padding:2px 10px; }
        .wl-sub       { font-size:13px; color:var(--muted); margin:0; }
        .wl-browse-btn { padding:9px 18px; border-radius:100px; background:var(--brand); color:white; font-size:13px; font-weight:700; text-decoration:none; }

        .wl-empty       { text-align:center; padding:80px 20px; background:var(--card); border-radius:24px; border:1px solid var(--border); }
        .wl-empty-icon  { display:flex; justify-content:center; margin-bottom:16px; color:var(--muted); }
        .wl-empty-title { font-size:20px; font-weight:900; color:var(--text); margin:0 0 8px; }
        .wl-empty-sub   { font-size:14px; color:var(--muted); margin:0 0 24px; max-width:360px; margin-left:auto; margin-right:auto; }
        .wl-empty-btn   { display:inline-block; padding:12px 28px; border-radius:14px; background:var(--brand); color:white; font-size:14px; font-weight:800; text-decoration:none; }

        .wl-grid      { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
        .wl-item-link { text-decoration:none; display:block; }
        .wl-item      { background:var(--card); border:1px solid var(--border); border-radius:16px; overflow:hidden; transition:box-shadow .15s, transform .15s; }
        .wl-item:hover { box-shadow:0 6px 24px var(--shadow-md); transform:translateY(-2px); }
        .wl-item-img  { height:180px; background:var(--skeleton); position:relative; overflow:hidden; }
        .wl-item-no-img { height:100%; display:flex; align-items:center; justify-content:center; }
        .wl-item-status-dot { position:absolute; top:10px; right:10px; width:10px; height:10px; border-radius:50%; border:2px solid var(--card); }
        .wl-item-body { padding:14px; }
        .wl-item-cat  { font-size:10px; font-weight:800; color:var(--brand); text-transform:uppercase; letter-spacing:.6px; margin:0 0 5px; }
        .wl-item-title { font-size:14px; font-weight:700; color:var(--text); margin:0 0 8px; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .wl-item-meta { display:flex; align-items:center; gap:10px; font-size:11px; color:var(--muted); font-weight:600; flex-wrap:wrap; }
        .wl-item-status { font-weight:700; }

        @media (max-width:640px) { .wl-grid { grid-template-columns:repeat(2,1fr); } }
        @media (max-width:400px) { .wl-grid { grid-template-columns:1fr; } }
      `}</style>
    </div>
  );
}
