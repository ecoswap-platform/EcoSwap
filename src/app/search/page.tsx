"use client";

import { useLanguage } from "@/providers/language.context";
import { useUserLocation, haversineKm } from "@/hooks/useUserLocation";

import { Suspense } from "react";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar    from "@/components/navbar/Navbar";
import SearchBar from "@/components/filters/SearchBar";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Item {
  id: string; title: string; description: string; category: string;
  images: string[]; urgency: string; status: string;
  distance?: number; condition?: string; created_at: string;
  latitude?: number | null; longitude?: number | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value:"relevance", label:"Most Relevant" },
  { value:"newest",    label:"Newest First" },
  { value:"urgent",    label:"Most Urgent" },
];

// Status badge colours — semi-transparent so they read on any bg (light or dark)
const STATUS_CFG: Record<string, { bg:string; color:string; border:string; dot:string }> = {
  available: {
    bg:     "var(--status-available-bg,#f0fdf4)",
    color:  "var(--status-available-text,#15803d)",
    border: "var(--status-available-border,#bbf7d0)",
    dot:    "#22c55e",
  },
  wanted: {
    bg:     "var(--status-wanted-bg,#fffbeb)",
    color:  "var(--status-wanted-text,#b45309)",
    border: "var(--status-wanted-border,#fde68a)",
    dot:    "#f59e0b",
  },
  traded: {
    bg:     "var(--status-traded-bg,#f3f4f6)",
    color:  "var(--status-traded-text,#6b7280)",
    border: "var(--status-traded-border,#e5e7eb)",
    dot:    "#9ca3af",
  },
};

function timeAgo(date: string) {
  const secs = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (secs < 60)     return "just now";
  if (secs < 3600)   return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400)  return `${Math.floor(secs / 3600)}h ago`;
  if (secs < 604800) return `${Math.floor(secs / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-IN", { day:"numeric", month:"short" });
}

// ─── Item Card ────────────────────────────────────────────────────────────────
function ItemCard({ item }: { item: Item }) {
  const s = STATUS_CFG[(item.status ?? "available").toLowerCase()] ?? STATUS_CFG.available;
  return (
    <Link href={`/items/${item.id}`} className="sp-card-link">
      <div className="sp-card"
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.transform  = "translateY(-3px)";
          el.style.boxShadow  = "0 8px 24px var(--shadow-hover,rgba(0,0,0,.14))";
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.transform  = "translateY(0)";
          el.style.boxShadow  = "0 2px 8px var(--shadow,rgba(0,0,0,.06))";
        }}
      >
        {/* ── Image area ── */}
        <div className="sp-card-img-wrap">
          {item.images?.[0]
            ? <img src={item.images[0]} alt={item.title} className="sp-card-img" />
            : <div className="sp-card-no-img"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.15}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>
          }

          {/* Status badge */}
          <span className="sp-status-badge"
            style={{ background:s.bg, color:s.color, border:`1px solid ${s.border}` }}>
            <span style={{ width:"5px", height:"5px", borderRadius:"50%", background:s.dot, display:"inline-block", marginRight:"4px" }} />
            {item.status}
          </span>

          {/* Urgent badge */}
          {item.urgency === "high" && (
            <span className="sp-urgent-badge">URGENT</span>
          )}
        </div>

        {/* ── Body ── */}
        <div className="sp-card-body">
          <span className="sp-card-category">{item.category}</span>
          <h3 className="sp-card-title">{item.title}</h3>
          <p className="sp-card-desc">{item.description}</p>

          <div className="sp-card-footer">
            {item.condition && (
              <span className="sp-condition-chip">{item.condition}</span>
            )}
            <div className="sp-card-meta-group">
              {item.distance != null && (
                <span className="sp-meta"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"2px"}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>{item.distance} km</span>
              )}
              <span className="sp-meta">{timeAgo(item.created_at)}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="sp-skeleton">
      <div className="sp-skeleton-img" />
      <div className="sp-skeleton-body">
        <div className="sp-skel-line" style={{ width:"60px", height:"10px" }} />
        <div className="sp-skel-line" style={{ width:"90%",  height:"14px" }} />
        <div className="sp-skel-line" style={{ width:"75%",  height:"12px" }} />
      </div>
    </div>
  );
}


// ─── Filter Sidebar ───────────────────────────────────────────────────────────
function FilterSidebar({
  filters, setFilters, onClose,
}: {
  filters: any;
  setFilters: (fn:(p:any)=>any) => void;
  onClose?: () => void;
}) {
  const { t } = useLanguage();

  const CATEGORY_LIST = [t("search2.allCategory"),"Books","Clothes","Electronics","Furniture","Food","Vehicles","Kitchen","Tools","Medical","Sports & Fitness","Toys & Games","Others"];
  const URGENCY_OPTS = [
    { value:"", label:t("search2.allUrgency"), dot:"transparent" },
    { value:"high",   label:t("filters.high"),   dot:"#ef4444" },
    { value:"medium", label:t("filters.medium"), dot:"#f59e0b" },
    { value:"low",    label:t("filters.low"),    dot:"#22c55e" },
  ];
  const STATUS_OPTS = [
    { value:"", label:t("search2.allStatus") },
    { value:"available", label:t("badges.available") },
    { value:"wanted",    label:t("badges.wanted") },
    { value:"traded",    label:t("badges.traded") },
  ];
  const CONDITION_OPTS = [
    { value:"", label:t("search2.allCondition") },
    { value:"new",      label:t("items.brandNew") },
    { value:"like-new", label:t("items.likeNew") },
    { value:"good",     label:t("items.good") },
    { value:"fair",     label:t("items.fair") },
  ];

  const toggle = (key:string, val:any) =>
    setFilters((p:any) => ({ ...p, [key]: val === p[key] ? undefined : val }));

  const activeCount = [
    filters.category, filters.urgency, filters.status,
    filters.condition, filters.distance,
  ].filter(Boolean).length;

  return (
    <div className="sp-filter-wrap">

      {/* Header */}
      <div className="sp-filter-header">
        <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
          <span className="sp-filter-title">Filters</span>
          {activeCount > 0 && <span className="sp-filter-count">{activeCount}</span>}
        </div>
        {activeCount > 0 && (
          <button className="sp-link-btn" onClick={() => setFilters(() => ({}))}>Clear all</button>
        )}
      </div>

      {/* ── Category ── */}
      <p className="sp-section-lbl">Category</p>
      <div className="sp-filter-list">
        {CATEGORY_LIST.map(cat => {
          const val    = cat === t("search2.allCategory") ? undefined : cat;
          const active = cat === t("search2.allCategory") ? !filters.category : filters.category === cat;
          return (
            <button key={cat}
              className={`sp-list-btn${active ? " sp-list-btn--active" : ""}`}
              onClick={() => setFilters((p:any) => ({ ...p, category:val }))}>
              <span>{cat}</span>
              {active && <span className="sp-check">✓</span>}
            </button>
          );
        })}
      </div>

      <div className="sp-rule" />

      {/* ── Urgency ── */}
      <p className="sp-section-lbl">Urgency</p>
      <div className="sp-filter-list" style={{ gap:"6px" }}>
        {URGENCY_OPTS.map(u => {
          const active = filters.urgency === u.value;
          return (
            <button key={u.value}
              className={`sp-urg-btn${active ? " sp-urg-btn--active" : ""}`}
              style={{ border:`1.5px solid ${active ? u.dot : "transparent"}` }}
              onClick={() => toggle("urgency", u.value)}>
              <span style={{ width:"8px", height:"8px", borderRadius:"50%", background:u.dot, flexShrink:0 }} />
              <span className="sp-urg-lbl">{u.label} Urgency</span>
            </button>
          );
        })}
      </div>

      <div className="sp-rule" />

      {/* ── Status ── */}
      <p className="sp-section-lbl">Status</p>
      <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", marginBottom:"16px" }}>
        {STATUS_OPTS.map(s => {
          const active = filters.status === s.value;
          return (
            <button key={s.value}
              className={`sp-pill-btn${active ? " sp-pill-btn--active" : ""}`}
              onClick={() => toggle("status", s.value)}>
              {s.label}
            </button>
          );
        })}
      </div>

      <div className="sp-rule" />

      {/* ── Condition ── */}
      <p className="sp-section-lbl">Condition</p>
      <div className="sp-filter-list" style={{ gap:"4px" }}>
        {CONDITION_OPTS.map(opt => {
          const active = filters.condition === opt.value;
          return (
            <label key={opt.value} className={`sp-check-row${active ? " sp-check-row--active" : ""}`}>
              <div className="sp-checkbox"
                style={{
                  borderColor: active ? "#16a34a" : "var(--border)",
                  background:  active ? "#16a34a" : "var(--card)",
                }}
                onClick={() => toggle("condition", opt.value)}>
                {active && <span style={{ color:"white", fontSize:"10px", fontWeight:900 }}>✓</span>}
              </div>
              <span className={`sp-check-lbl${active ? " sp-check-lbl--active" : ""}`}>{opt.label}</span>
            </label>
          );
        })}
      </div>

      <div className="sp-rule" />

      {/* ── Distance Slider ── */}
      <p className="sp-section-lbl">
        Distance
        {filters.distanceTouched && filters.distance
          ? <span style={{ float:"right", color:"var(--brand)", fontWeight:700, fontSize:"12px" }}>{filters.distance} km</span>
          : <span style={{ float:"right", color:"var(--muted)", fontSize:"11px" }}>Not set</span>}
      </p>
      <div>
        <input type="range" min={1} max={100} step={1}
          value={filters.distance ?? 50}
          onChange={e => setFilters((p:any) => ({ ...p, distance: Number(e.target.value), distanceTouched: true }))}
          style={{ width:"100%", accentColor:"#16a34a", cursor:"pointer", margin:"4px 0" }}
        />
        <div style={{ display:"flex", justifyContent:"space-between", fontSize:"10px", color:"var(--muted)", fontWeight:600 }}>
          <span>1 km</span>
          <span>100 km</span>
        </div>
        {filters.distanceTouched && (
          <button onClick={() => setFilters((p:any) => { const n={...p}; delete n.distance; delete n.distanceTouched; return n; })}
            style={{ marginTop:"6px", fontSize:"10px", fontWeight:700, color:"var(--muted)", background:"none", border:"none", cursor:"pointer", padding:0 }}>
            ✕ Clear distance
          </button>
        )}
      </div>

      {onClose && (
        <button className="sp-apply-btn" onClick={onClose}>Apply Filters →</button>
      )}
    </div>
  );
}

// ─── Search Content ───────────────────────────────────────────────────────────
function SearchContent() {
  const { t } = useLanguage();

  const CATEGORY_LIST = [t("search2.allCategory"), "Books","Clothes","Electronics","Furniture","Food","Vehicles","Kitchen","Tools","Medical","Sports & Fitness","Toys & Games","Others"];
  const URGENCY_OPTS = [
    { value:"", label:t("search2.allUrgency"), dot:"transparent" },
    { value:"high", label:t("filters.high"), dot:"#ef4444" },
    { value:"medium", label:t("filters.medium"), dot:"#f59e0b" },
    { value:"low", label:t("filters.low"), dot:"#22c55e" },
  ];
  const STATUS_OPTS = [
    { value:"", label:t("search2.allStatus") },
    { value:"available", label:t("badges.available") },
    { value:"wanted", label:t("badges.wanted") },
    { value:"traded", label:t("badges.traded") },
  ];
  const CONDITION_OPTS = [
    { value:"", label:t("search2.allCondition") },
    { value:"new", label:t("items.brandNew") },
    { value:"like-new", label:t("items.likeNew") },
    { value:"good", label:t("items.good") },
    { value:"fair", label:t("items.fair") },
  ];
  const SORT_OPTS_T = [
    { value:"relevance", label:t("search2.mostRelevant") },
    { value:"newest", label:t("sort.newest") },
    { value:"urgent", label:t("sort.urgent") },
  ];
  const SORT_OPTS = [
    { value:"relevance", label:t("search.showing") === t("search.showing") ? "Most Relevant" : "Most Relevant" },
    { value:"newest",    label:t("sort.newest") },
    { value:"urgent",    label:t("sort.urgent") },
  ];
  const searchParams = useSearchParams();
  const router       = useRouter();
  const query        = searchParams.get("q") ?? "";

  const [items,      setItems]      = useState<Item[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [filters,    setFilters]    = useState<any>({});
  const [sort,       setSort]       = useState("relevance");
  const [totalCount, setTotalCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const userCoords = useUserLocation();

  const fetchResults = useCallback(async () => {
    if (!query.trim()) return;
    setLoading(true);
    const params = new URLSearchParams();
    params.set("search", query);
    if (filters.category)  params.set("category",  filters.category);
    if (filters.urgency)   params.set("urgency",   filters.urgency);
    if (filters.status)    params.set("status",    filters.status.toLowerCase());
    if (filters.condition) params.set("condition", filters.condition);
    // distance is client-side only — don't send to API
    params.set("sort", sort);
    const res  = await fetch(`/api/items?${params.toString()}`, { cache:"no-store" });
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.items ?? [];
    setItems(list);
    setTotalCount(list.length); // raw count before distance filter
    setLoading(false);
  }, [query, filters, sort]);

  useEffect(() => { fetchResults(); }, [fetchResults]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  // Client-side distance filter — only active when user explicitly touched the slider
  const distKm = (filters.distanceTouched && filters.distance) ? Number(filters.distance) : 0;
  const filteredItems = (distKm > 0 && userCoords)
    ? items.filter(item => {
        if (!item.latitude || !item.longitude) return false;
        return haversineKm(userCoords.lat, userCoords.lng, item.latitude, item.longitude) <= distKm;
      })
    : items;

  const handleNewSearch = (value:string) => {
    if (!value.trim()) return;
    router.push(`/search?q=${encodeURIComponent(value.trim())}`);
  };

  const activeFilterCount = [
    filters.category, filters.urgency, filters.status,
    filters.condition, filters.distanceTouched ? filters.distance : undefined,
  ].filter(Boolean).length;

  const chips = [
    ...(filters.category  ? [{ label:filters.category,               key:"category"  }] : []),
    ...(filters.urgency   ? [{ label:`${filters.urgency} urgency`,    key:"urgency"   }] : []),
    ...(filters.status    ? [{ label:filters.status,                  key:"status"    }] : []),
    ...(filters.condition ? [{ label:filters.condition,               key:"condition" }] : []),
    ...(filters.distanceTouched && filters.distance ? [{ label:`Within ${filters.distance} km`, key:"distance" }] : []),
  ];
  const removeChip = (key:string) =>
    setFilters((p:any) => {
      const n={...p};
      delete n[key];
      if (key === "distance") delete n.distanceTouched;
      return n;
    });

  return (
    <>
      <style>{CSS}</style>

      <div className="sp-root">
        <Navbar centerContent={<SearchBar defaultValue={query} onSearch={handleNewSearch} />} />

        {/* ── Below-navbar search bar (visible on mobile + tablet ≤1023px) ── */}
        <div className="ip-mobile-search">
          <SearchBar defaultValue={query} onSearch={handleNewSearch} />
        </div>

        {/* ── Page header ── */}
        <div className="sp-page-header">
          <div className="sp-page-header-inner">

            {/* Breadcrumb */}
            <div className="sp-breadcrumb">
              <Link href="/items" className="sp-breadcrumb-link">Home</Link>
              <span className="sp-breadcrumb-sep">›</span>
              <span className="sp-breadcrumb-cur">Results for &ldquo;{query}&rdquo;</span>
            </div>

            {/* Title + desktop sort */}
            <div className="sp-title-row">
              <div>
                {/* <h1 className="sp-page-title">
                  Results for <span className="sp-query-highlight">&ldquo;{query}&rdquo;</span>
                </h1> */}
                {!loading && (
                  <p className="sp-result-count">
                    {totalCount === 0
                      ? "No items found"
                      : `${totalCount} item${totalCount !== 1 ? "s" : ""} found`}
                  </p>
                )}
              </div>

              <div className="sp-sort-row">
                <span className="sp-sort-label">Sort by:</span>
                <select className="sp-select" value={sort}
                  onChange={e => setSort(e.target.value)}>
                  {SORT_OPTS_T.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
            </div>

            {/* Active chips */}
            {chips.length > 0 && (
              <div className="sp-chips">
                {chips.map(chip => (
                  <span key={chip.key} className="sp-chip">
                    {chip.label}
                    <button className="sp-chip-x" onClick={() => removeChip(chip.key)}>✕</button>
                  </span>
                ))}
                <button className="sp-chip-clearall" onClick={() => setFilters({})}>Clear all</button>
              </div>
            )}
          </div>
        </div>

        {/* ── Main layout ── */}
        <div className="sp-layout-wrap">
          <div className="sp-layout-grid sg">

            {/* Desktop sidebar */}
            <aside className="sp-sidebar desktop-sidebar">
              <FilterSidebar filters={filters} setFilters={setFilters} />
            </aside>

            {/* Results */}
            <div>
              {/* Mobile toolbar */}
              <div className="sp-mobile-bar mobile-toolbar">
                <button className="sp-mobile-filter-btn" onClick={() => setDrawerOpen(true)}>
                  <svg style={{ width:"15px", height:"15px" }} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 8h10M11 12h2M9 16h6" />
                  </svg>
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="sp-filter-dot">{activeFilterCount}</span>
                  )}
                </button>
                <select className="sp-select sp-select-flex" value={sort}
                  onChange={e => setSort(e.target.value)}>
                  {SORT_OPTS_T.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>

              {/* Skeletons */}
              {loading && (
                <div className="rg sp-results-grid">
                  {Array.from({ length:9 }).map((_,i) => <SkeletonCard key={i} />)}
                </div>
              )}

              {/* Empty */}
              {!loading && items.length === 0 && (
                <div className="sp-empty">
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:"16px" }}><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.5}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>
                  <h2 className="sp-empty-title">No results for &ldquo;{query}&rdquo;</h2>
                  <p className="sp-empty-sub">Try different keywords or clear some filters.</p>
                  <div style={{ display:"flex", gap:"10px", flexWrap:"wrap", justifyContent:"center" }}>
                    {activeFilterCount > 0 && (
                      <button className="sp-empty-clear-btn" onClick={() => setFilters({})}>
                        Clear filters
                      </button>
                    )}
                    <Link href="/items" className="sp-empty-browse-btn">Browse all items</Link>
                  </div>
                </div>
              )}

              {/* Grid */}
              {!loading && items.length > 0 && (
                <div className="rg sp-results-grid">
                  {filteredItems.map(item => <ItemCard key={item.id} item={item} />)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop */}
      <div className="sp-backdrop"
        style={{ opacity:drawerOpen?1:0, pointerEvents:drawerOpen?"auto":"none" }}
        onClick={() => setDrawerOpen(false)} />

      {/* Mobile drawer */}
      <div className="sp-drawer" style={{ transform:drawerOpen?"translateX(0)":"translateX(-100%)" }}>
        <div className="sp-drawer-head">
          <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
            <button className="sp-drawer-back" onClick={() => setDrawerOpen(false)}>
              <svg style={{ width:"16px", height:"16px" }} fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="sp-filter-title">Filters</span>
          </div>
          {activeFilterCount > 0 && (
            <button className="sp-link-btn" onClick={() => setFilters({})}>Clear all</button>
          )}
        </div>
        <div style={{ flex:1, overflowY:"auto", padding:"8px 20px" }}>
          <FilterSidebar filters={filters} setFilters={setFilters} onClose={() => setDrawerOpen(false)} />
        </div>
      </div>
    <Footer />
  </>
  );
}

// ─── Page export ──────────────────────────────────────────────────────────────
export default function SearchPage() {
  return (
    <Suspense fallback={
      <>
        <style>{CSS}</style>
        <div className="sp-root sp-suspense">
          <div style={{ textAlign:"center" }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px" }}><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.4}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></div>
            <p style={{ fontSize:"14px", color:"var(--muted)", fontWeight:600 }}>Loading search…</p>
          </div>
        </div>
      </>
    }>
      <SearchContent />
    </Suspense>
  );
}

// ─── CSS — every colour uses a CSS variable ────────────────────────────────────
// The only hardcoded colours are intentional brand elements:
//   • urgency dots (#ef4444 / #f59e0b / #22c55e) — always coloured
//   • green gradient submit / browse buttons   — always green
//   • active checkbox fill (#16a34a)           — always green
const CSS = `
  /* ─── Keyframes ─── */
  @keyframes sp-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  /* ─── Root ─── */
  .sp-root     { min-height:100vh; background:var(--bg); display:flex; flex-direction:column; }
  .sp-suspense { align-items:center; justify-content:center; }

  /* ─── Page header ─── */
  .sp-page-header       { background:var(--card); border-bottom:1px solid var(--border); padding:14px 24px; }
  .sp-page-header-inner { max-width:1400px; margin:0 auto; }

  .sp-breadcrumb      { display:flex; align-items:center; gap:6px; font-size:12px; margin-bottom:8px; }
  .sp-breadcrumb-link { color:var(--muted); text-decoration:none; font-weight:500; }
  .sp-breadcrumb-link:hover { color:var(--brand); }
  .sp-breadcrumb-sep  { color:var(--border); }
  .sp-breadcrumb-cur  { color:var(--text); font-weight:600; }

  .sp-title-row      { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .sp-page-title     { font-size:20px; font-weight:900; color:var(--text); margin:0; }
  .sp-query-highlight { color:var(--brand); }
  .sp-result-count   { font-size:13px; color:var(--muted); margin:3px 0 0; font-weight:500; }

  .sp-sort-row   { display:flex; align-items:center; gap:8px; }
  .sp-sort-label { font-size:12px; color:var(--muted); font-weight:600; }

  /* ── Select ── */
  .sp-select {
    padding:7px 12px; border-radius:10px;
    border:1.5px solid var(--border);
    background:var(--card); color:var(--text);
    font-size:13px; font-weight:600; cursor:pointer;
    outline:none; font-family:inherit;
    transition:border-color .15s;
  }
  .sp-select:focus { border-color:var(--brand); }
  .sp-select-flex  { flex:1; padding:9px 12px; }

  /* ── Active filter chips ── */
  .sp-chips        { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; }
  .sp-chip         { display:inline-flex; align-items:center; gap:6px; padding:4px 10px 4px 12px; border-radius:100px; background:rgba(22,163,74,.12); color:var(--brand); border:1px solid rgba(22,163,74,.3); font-size:12px; font-weight:700; }
  .sp-chip-x       { background:rgba(22,163,74,.18); border:none; border-radius:50%; width:16px; height:16px; cursor:pointer; display:flex; align-items:center; justify-content:center; color:var(--brand); font-size:10px; font-weight:900; padding:0; line-height:1; }
  .sp-chip-clearall { padding:4px 12px; border-radius:100px; border:1px solid rgba(239,68,68,.3); background:rgba(239,68,68,.08); color:#f87171; font-size:12px; font-weight:700; cursor:pointer; }

  /* ─── Layout ─── */
  .sp-layout-wrap { max-width:1400px; margin:0 auto; width:100%; padding:24px; flex:1; }
  .sp-layout-grid { display:grid; grid-template-columns:260px 1fr; gap:28px; align-items:start; }
  .sp-results-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
  /* ── Chunked scroll row — desktop grid ── */
  .sr-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    margin-bottom: 4px;
  }
  

  /* ─── Desktop sidebar ─── */
  .sp-sidebar {
    position:sticky; top:90px;
    background:var(--card);
    border-radius:18px; padding:20px;
    border:1px solid var(--border);
    box-shadow:0 2px 12px var(--shadow,rgba(0,0,0,.04));
  }

  /* ─── Filter sidebar internals ─── */
  .sp-filter-wrap   { display:flex; flex-direction:column; }
  .sp-filter-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:20px; }
  .sp-filter-title  { font-size:15px; font-weight:800; color:var(--text); }
  .sp-filter-count  { background:#16a34a; color:white; font-size:10px; font-weight:800; width:18px; height:18px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; }
  .sp-link-btn      { font-size:12px; font-weight:700; color:var(--brand); background:none; border:none; cursor:pointer; font-family:inherit; }
  .sp-section-lbl   { font-size:11px; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:.7px; margin:0 0 8px; }
  .sp-filter-list   { display:flex; flex-direction:column; gap:2px; margin-bottom:16px; }
  .sp-rule          { height:1px; background:var(--border); margin-bottom:16px; }

  /* Category / distance rows */
  .sp-list-btn {
    display:flex; align-items:center; justify-content:space-between;
    padding:8px 10px; border-radius:10px; border:none;
    background:transparent; color:var(--muted);
    font-weight:500; font-size:13px; cursor:pointer;
    text-align:left; width:100%; font-family:inherit;
    transition:background .12s;
  }
  .sp-list-btn:hover        { background:var(--hover); color:var(--text); }
  .sp-list-btn--active      { background:rgba(22,163,74,.12) !important; color:var(--brand) !important; font-weight:700 !important; }
  .sp-check                 { font-size:12px; }

  /* Urgency */
  .sp-urg-btn {
    display:flex; align-items:center; gap:8px;
    padding:8px 10px; border-radius:10px;
    background:transparent; cursor:pointer;
    text-align:left; width:100%; font-family:inherit;
    transition:background .12s;
  }
  .sp-urg-btn:hover      { background:var(--hover); }
  .sp-urg-btn--active    { background:var(--hover); }
  .sp-urg-lbl            { font-size:13px; font-weight:500; color:var(--text); }
  .sp-urg-btn--active .sp-urg-lbl { font-weight:700; }

  /* Status pill */
  .sp-pill-btn {
    padding:6px 14px; border-radius:100px;
    font-size:12px; font-weight:700;
    border:1.5px solid var(--border);
    background:transparent; color:var(--muted);
    cursor:pointer; font-family:inherit;
    transition:all .15s;
  }
  .sp-pill-btn:hover        { border-color:var(--brand); color:var(--text); }
  .sp-pill-btn--active      { border-color:#16a34a !important; background:rgba(22,163,74,.12) !important; color:var(--brand) !important; }

  /* Condition checkbox */
  .sp-check-row {
    display:flex; align-items:center; gap:10px;
    padding:7px 10px; border-radius:10px;
    cursor:pointer; background:transparent;
    transition:background .12s;
  }
  .sp-check-row:hover       { background:var(--hover); }
  .sp-check-row--active     { background:rgba(22,163,74,.08); }
  .sp-checkbox {
    width:16px; height:16px; border-radius:4px;
    flex-shrink:0; border:2px solid;
    display:flex; align-items:center; justify-content:center;
    cursor:pointer; transition:background .12s;
  }
  .sp-check-lbl             { font-size:13px; font-weight:400; color:var(--text); }
  .sp-check-lbl--active     { font-weight:700; color:var(--brand); }

  /* Apply button */
  .sp-apply-btn {
    width:100%; padding:14px; border-radius:14px; border:none;
    background:linear-gradient(135deg,#16a34a,#15803d);
    color:white; font-weight:800; font-size:14px;
    cursor:pointer; box-shadow:0 4px 16px rgba(22,163,74,.3);
    font-family:inherit; margin-top:8px;
    transition:opacity .2s;
  }
  .sp-apply-btn:hover { opacity:.9; }

  /* ─── Mobile toolbar ─── */
  .sp-mobile-bar        { display:flex; align-items:center; gap:10px; margin-bottom:16px; }
  .sp-mobile-filter-btn {
    display:flex; align-items:center; gap:6px;
    padding:9px 16px; border-radius:12px;
    border:1.5px solid var(--border);
    background:var(--card); color:var(--text);
    font-size:13px; font-weight:700; cursor:pointer;
    position:relative; font-family:inherit;
    transition:border-color .15s;
  }
  .sp-mobile-filter-btn:hover { border-color:var(--brand); }
  .sp-filter-dot {
    position:absolute; top:-6px; right:-6px;
    background:#16a34a; color:white;
    border-radius:50%; width:18px; height:18px;
    font-size:10px; font-weight:800;
    display:flex; align-items:center; justify-content:center;
  }

  /* ─── Responsive breakpoints ─── */
  .desktop-sidebar { display:block; }
  .mobile-toolbar  { display:none !important; }
  @media (max-width:1024px) {
    .sg              { grid-template-columns:1fr !important; }
    .desktop-sidebar { display:none !important; }
    .mobile-toolbar  { display:flex !important; }
    .rg              { grid-template-columns:repeat(2,1fr) !important; }
    .sr-row          { grid-template-columns:repeat(2,1fr) !important; }
    .sr-grid-row     { grid-template-columns:repeat(2,1fr) !important; }
  }
  @media (max-width:540px) {
    .rg     { grid-template-columns:1fr !important; }
    .rg { grid-template-columns:repeat(2,1fr) !important; }
    .sp-results-grid { grid-template-columns:repeat(2,1fr) !important; }
  }
  @media (max-width:540px) {
    .rg { grid-template-columns:repeat(2,1fr) !important; }
    .sp-results-grid { grid-template-columns:repeat(2,1fr) !important; }
  }

  /* ─── Item cards ─── */
  .sp-card-link { text-decoration:none; display:block; height:100%; }
  .sp-card {
    background:var(--card);
    border-radius:16px;
    border:1px solid var(--border);
    overflow:hidden;
    box-shadow:0 2px 8px var(--shadow,rgba(0,0,0,.06));
    transition:transform .18s ease, box-shadow .18s ease;
    cursor:pointer; height:100%; display:flex; flex-direction:column;
  }
  .sp-card-img-wrap { height:180px; background:var(--skeleton,#e5e7eb); position:relative; overflow:hidden; flex-shrink:0; }
  .sp-card-img      { width:100%; height:100%; object-fit:cover; display:block; }
  .sp-card-no-img   { height:100%; display:flex; align-items:center; justify-content:center; font-size:40px; opacity:.15; }

  /* Status / urgent badges */
  .sp-status-badge {
    position:absolute; top:10px; left:10px;
    padding:3px 9px; border-radius:100px;
    font-size:10px; font-weight:700;
    display:inline-flex; align-items:center;
  }
  .sp-urgent-badge {
    position:absolute; top:10px; right:10px;
    padding:3px 9px; border-radius:100px;
    font-size:10px; font-weight:700;
    background:rgba(190,18,60,.12);
    color:#f43f5e;
    border:1px solid rgba(190,18,60,.25);
  }

  /* Card body */
  .sp-card-body     { padding:14px 16px; display:flex; flex-direction:column; gap:6px; flex:1; }
  .sp-card-category { font-size:10px; font-weight:800; color:var(--brand); text-transform:uppercase; letter-spacing:.6px; }
  .sp-card-title    { font-size:14px; font-weight:700; color:var(--text); line-height:1.35; margin:0; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .sp-card-desc     { font-size:12px; color:var(--muted); line-height:1.5; margin:0; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .sp-card-footer   { margin-top:auto; padding-top:10px; display:flex; align-items:center; justify-content:space-between; }
  .sp-card-meta-group { display:flex; align-items:center; gap:8px; margin-left:auto; }

  .sp-condition-chip { font-size:11px; font-weight:600; color:var(--muted); background:var(--hover); padding:2px 8px; border-radius:100px; }
  .sp-meta           { font-size:11px; color:var(--muted); font-weight:600; }

  /* ─── Skeleton ─── */
  .sp-skeleton      { background:var(--card); border-radius:16px; overflow:hidden; border:1px solid var(--border); }
  .sp-skeleton-img  {
    height:180px;
    background:linear-gradient(90deg, var(--skeleton,#e5e7eb) 25%, var(--border) 50%, var(--skeleton,#e5e7eb) 75%);
    background-size:200% 100%;
    animation:sp-shimmer 1.5s infinite;
  }
  .sp-skeleton-body { padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
  .sp-skel-line     {
    background:linear-gradient(90deg, var(--skeleton,#e5e7eb) 25%, var(--border) 50%, var(--skeleton,#e5e7eb) 75%);
    background-size:200% 100%;
    border-radius:6px;
    animation:sp-shimmer 1.5s infinite;
  }

  /* ─── Empty state ─── */
  .sp-empty           { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 24px; text-align:center; background:var(--card); border-radius:20px; border:1px solid var(--border); }
  .sp-empty-title     { font-size:20px; font-weight:800; color:var(--text); margin:0 0 8px; }
  .sp-empty-sub       { font-size:14px; color:var(--muted); margin:0 0 24px; max-width:340px; line-height:1.6; }
  .sp-empty-clear-btn { padding:10px 20px; border-radius:12px; border:1.5px solid var(--brand); background:rgba(22,163,74,.1); color:var(--brand); font-weight:700; font-size:13px; cursor:pointer; font-family:inherit; }
  .sp-empty-browse-btn { padding:10px 20px; border-radius:12px; border:none; background:#16a34a; color:white; font-weight:700; font-size:13px; text-decoration:none; display:inline-block; }

  /* ─── Mobile drawer ─── */
  .sp-backdrop { position:fixed; inset:0; z-index:50; background:rgba(0,0,0,.5); backdrop-filter:blur(4px); transition:opacity .3s; }
  .sp-drawer   {
    position:fixed; left:0; top:0; bottom:0; z-index:51;
    width:82vw; max-width:340px;
    background:var(--card);
    box-shadow:4px 0 32px rgba(0,0,0,.18);
    display:flex; flex-direction:column;
    transition:transform .3s ease;
  }
  .sp-drawer-head {
    display:flex; align-items:center; justify-content:space-between;
    padding:16px 20px; border-bottom:1px solid var(--border);
  }
  .sp-drawer-back {
    width:32px; height:32px; border-radius:10px;
    background:var(--hover); border:none; cursor:pointer;
    display:flex; align-items:center; justify-content:center;
    color:var(--text);
  }
  @media (min-width:1024px) {
    /* At ≥1024px the navbar has the search bar — hide the below-navbar one */
    .ip-mobile-search { display:none; }
  }
  /* ip-mobile-search is defined here for the search page */
  .ip-mobile-search {
    position:sticky; top:60px; z-index:40;
    background:var(--card); border-bottom:1px solid var(--border);
    padding:10px 16px; box-shadow:0 2px 8px var(--shadow);
  }
`;