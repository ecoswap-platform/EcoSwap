"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useUserLocation, haversineKm, formatDistance } from "@/hooks/useUserLocation";
import { useLanguage } from "@/providers/language.context";
import { Star, TrendingUp, Sparkles, ArrowLeftRight, Globe, MapPin, Eye } from "lucide-react";

interface Item {
  id: string; title: string; category: string; condition?: string;
  urgency?: string; images?: string[]; location_label?: string;
  latitude?: number; longitude?: number; views?: number;
  interested?: number; created_at: string; status: string; _score?: number;
}

interface SectionConfig {
  titleKey: string;
  subtitleKey: string;
  icon: React.ReactNode;
  cls: string;
  endpoint: string;
  params?: Record<string, string>;
}

const LIMIT = 20;

const STATUS_CFG: Record<string, { bg: string; color: string; dot: string }> = {
  available: { bg: "#f0fdf4", color: "#15803d", dot: "#22c55e" },
  wanted: { bg: "#fffbeb", color: "#b45309", dot: "#f59e0b" },
  traded: { bg: "#f3f4f6", color: "#6b7280", dot: "#9ca3af" },
};

// ── Single sliding section ──────────────────────────────────────────────────
function Section({ cfg, userLat, userLng }: {
  cfg: SectionConfig; userLat: number; userLng: number;
}) {
  const { t } = useLanguage();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [fetching, setFetching] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const userCoords = useUserLocation();

  // KEY FIX: serialize cfg.params to a stable string primitive.
  // cfg.params is a new {} object every parent render. Using it directly
  // in useCallback deps causes fetchBatch to be recreated every render,
  // which triggers useEffect → setState → re-render → infinite loop.
  // A string is compared by VALUE so React won't see a change when contents are the same.
  const paramsKey = JSON.stringify(cfg.params ?? {});

  const fetchBatch = useCallback(async (off: number) => {
    setFetching(true);
    setError(null);
    try {
      const extraParams = JSON.parse(paramsKey) as Record<string, string>;
      const params = new URLSearchParams({
        limit: String(LIMIT), offset: String(off),
        ...(userLat ? { lat: String(userLat), lng: String(userLng) } : {}),
        ...extraParams,
      });
      const res = await fetch(`${cfg.endpoint}?${params}`, { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Server error ${res.status}`);
      }
      const data = await res.json();
      const newItems: Item[] = data.items ?? [];
      setItems(prev => off === 0 ? newItems : [...prev, ...newItems]);
      setHasMore(data.hasMore ?? false);
      const nextOff = off + LIMIT;
      setOffset(nextOff);
      offsetRef.current = nextOff;
    } catch (err: any) {
      if (off === 0) setError(err?.message ?? "Failed to load items");
    } finally {
      setFetching(false);
      setLoading(false);
    }
    // paramsKey is a string primitive — safe value-based comparison, no object ref issue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.endpoint, paramsKey, userLat, userLng]);

  useEffect(() => {
    offsetRef.current = 0;
    setOffset(0);
    fetchBatch(0);
  }, [fetchBatch]);

  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return;
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !fetching && hasMore) {
        fetchBatch(offsetRef.current);
      }
    }, { root: scrollRef.current, threshold: 0.5 });
    obs.observe(sentinelRef.current);
    return () => obs.disconnect();
  }, [fetchBatch, fetching, hasMore]);

  if (!loading && !error && items.length === 0) return null;

  // Show offline/error state with retry button
  if (error) return (
    <section className={`rs-section ${cfg.cls}`}>
      <div className="rs-header">
        <div className="rs-icon-wrap">{cfg.icon}</div>
        <div style={{ flex: 1 }}>
          <h2 className="rs-title">{t(cfg.titleKey)}</h2>
          <p className="rs-sub">{t(cfg.subtitleKey)}</p>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px 14px", background: "var(--hover)", borderRadius: "14px", border: "1px solid var(--border)" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
        <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", flex: 1 }}>{error}</p>
        <button onClick={() => { setLoading(true); setError(null); fetchBatch(0); }}
          style={{ padding: "6px 14px", borderRadius: "10px", border: "1.5px solid var(--brand)", background: "transparent", color: "var(--brand)", fontSize: "12px", fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>
          Retry
        </button>
      </div>
    </section>
  );

  const slide = (dir: "l" | "r") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === "r" ? 440 : -440, behavior: "smooth" });
  };

  return (
    <section className={`rs-section ${cfg.cls}`}>
      <div className="rs-header">
        <div className="rs-icon-wrap">{cfg.icon}</div>
        <div style={{ flex: 1 }}>
          <h2 className="rs-title">{t(cfg.titleKey)}</h2>
          <p className="rs-sub">{t(cfg.subtitleKey)}</p>
        </div>
        {/* Slide arrow buttons */}
        <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
          <button onClick={() => slide("l")} className="rs-arrow-btn" aria-label="Scroll left">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <button onClick={() => slide("r")} className="rs-arrow-btn" aria-label="Scroll right">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        </div>
      </div>

      <div className="rs-scroll" ref={scrollRef}>
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
          : items.map(item => <ItemCard key={item.id} item={item} userCoords={userCoords} />)
        }
        {hasMore && !loading && (
          <div ref={sentinelRef} style={{ minWidth: "40px", flexShrink: 0 }}>
            {fetching && <SkeletonCard />}
          </div>
        )}
      </div>
    </section>
  );
}

// ── Item card ───────────────────────────────────────────────────────────────
function ItemCard({ item, userCoords }: { item: Item; userCoords: { lat: number; lng: number } | null }) {
  const { t } = useLanguage();
  const st = STATUS_CFG[item.status] ?? STATUS_CFG.available;
  let dist: string | null = null;
  if (userCoords && item.latitude && item.longitude) {
    dist = formatDistance(haversineKm(userCoords.lat, userCoords.lng, item.latitude, item.longitude));
  }
  const coverImg = item.images?.[0];

  return (
    <Link href={`/items/${item.id}`} className="rs-card-link">
      <div className="rs-card">
        <div className="rs-img-wrap">
          {coverImg
            ? <img src={coverImg} alt={item.title} className="rs-img" loading="lazy" />
            : <div className="rs-no-img">
              <Package size={36} style={{ opacity: .2, color: "var(--muted)" }} />
            </div>}
          <span className="rs-status-badge" style={{ background: st.bg, color: st.color }}>
            <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: st.dot, display: "inline-block", marginRight: "4px" }} />
            {item.status}
          </span>
          {item.urgency === "high" && (
            <span className="rs-urgent-badge">{t("badges.urgent")}</span>
          )}
          {dist && (
            <span className="rs-dist-badge">
              <MapPin size={9} style={{ display: "inline", marginRight: "2px" }} />
              {dist}
            </span>
          )}
        </div>
        <div className="rs-body">
          <p className="rs-cat">{item.category}</p>
          <h3 className="rs-title-card">{item.title}</h3>
          <div className="rs-meta">
            {item.condition && <span className="rs-cond">{item.condition}</span>}
            <span className="rs-views">
              <Eye size={10} style={{ display: "inline", marginRight: "2px", opacity: .6 }} />
              {item.views ?? 0}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

// tiny local reference just for the no-image placeholder
function Package({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function SkeletonCard() {
  return (
    <div className="rs-card-link">
      <div className="rs-card rs-skeleton-card">
        <div className="rs-img-wrap rs-skel-img" />
        <div className="rs-body">
          <div className="rs-skel-line" style={{ width: "55%", height: "9px" }} />
          <div className="rs-skel-line" style={{ width: "80%", height: "13px", marginTop: "6px" }} />
          <div className="rs-skel-line" style={{ width: "40%", height: "9px", marginTop: "6px" }} />
        </div>
      </div>
    </div>
  );
}

// ── InfiniteGrid ─────────────────────────────────────────────────────────────
function InfiniteGrid({ userLat, userLng }: { userLat: number; userLng: number }) {
  const { t } = useLanguage();
  const [row1, setRow1] = useState<Item[]>([]);
  const [row2, setRow2] = useState<Item[]>([]);
  const [off1, setOff1] = useState(0);
  const [off2, setOff2] = useState(0);
  const [more1, setMore1] = useState(true);
  const [more2, setMore2] = useState(true);
  const [fetch1, setFetch1] = useState(false);
  const [fetch2, setFetch2] = useState(false);
  const [tried2, setTried2] = useState(false);
  const [init, setInit] = useState(true);
  const [gridError, setGridError] = useState<string | null>(null);
  const ref1 = useRef<HTMLDivElement>(null);
  const ref2 = useRef<HTMLDivElement>(null);
  const s1 = useRef<HTMLDivElement>(null);
  const s2 = useRef<HTMLDivElement>(null);
  const offRef1 = useRef(0);
  const offRef2 = useRef(0);
  const userCoords = useUserLocation();

  const load = useCallback(async (row: 1 | 2, off: number) => {
    const setFetch = row === 1 ? setFetch1 : setFetch2;
    const setData = row === 1 ? setRow1 : setRow2;
    const setOff = row === 1 ? setOff1 : setOff2;
    const setMore = row === 1 ? setMore1 : setMore2;
    setFetch(true);
    try {
      const params = new URLSearchParams({ limit: String(LIMIT), offset: String(off) });
      if (userLat) { params.set("lat", String(userLat)); params.set("lng", String(userLng)); }
      const res = await fetch(`/api/items/all?${params}`, { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Server error ${res.status}`);
      }
      const data = await res.json();
      const batch: Item[] = data.items ?? [];
      setData(prev => off === 0 ? batch : [...prev, ...batch]);
      setMore(data.hasMore ?? false);
      const nextOff = off + LIMIT;
      setOff(nextOff);
      if (row === 1) offRef1.current = nextOff; else offRef2.current = nextOff;
    } catch (err: any) {
      if (off === 0 && row === 1) setGridError(err?.message ?? "Failed to load items");
    } finally {
      setFetch(false);
      if (row === 1) setInit(false);
      if (row === 2) setTried2(true);
    }
  }, [userLat, userLng]);

  // Only load Row 1 initially; Row 2 loads when Row 1 fills up
  useEffect(() => {
    offRef1.current = 0; setOff1(0);
    offRef2.current = 0; setOff2(0);
    load(1, 0);
  }, [load]);

  // When row1 has items, trigger row2 load (lower threshold to 10 items)
  useEffect(() => {
    if (!init && row1.length >= 10 && !tried2 && !fetch2) {
      load(2, row1.length);
    }
  }, [init, row1.length, tried2, fetch2, load]);

  useEffect(() => {
    if (!s1.current || !more1) return;
    const obs = new IntersectionObserver(e => {
      if (e[0].isIntersecting && !fetch1) load(1, offRef1.current);
    }, { root: ref1.current, threshold: 0.5 });
    obs.observe(s1.current);
    return () => obs.disconnect();
  }, [load, fetch1, more1]);

  useEffect(() => {
    if (!s2.current || !more2) return;
    const obs = new IntersectionObserver(e => {
      if (e[0].isIntersecting && !fetch2) load(2, offRef2.current);
    }, { root: ref2.current, threshold: 0.5 });
    obs.observe(s2.current);
    return () => obs.disconnect();
  }, [load, fetch2, more2]);

  const slideRow = (rowRef: React.RefObject<HTMLDivElement>, dir: "l" | "r") => {
    if (!rowRef.current) return;
    rowRef.current.scrollBy({ left: dir === "r" ? 440 : -440, behavior: "smooth" });
  };

  return (
    <div className="rs-grid-section">
      <div className="rs-header">
        <div className="rs-icon-wrap">
          <Globe size={18} strokeWidth={2} style={{ color: "#3b82f6" }} />
        </div>
        <div style={{ flex: 1 }}>
          <h2 className="rs-title">{t("sections.browseAll")}</h2>
          <p className="rs-sub">{t("sections.browseAllSub")}</p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
          <button onClick={() => slideRow(ref1, "l")} className="rs-arrow-btn" aria-label="Row 1 left">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <button onClick={() => slideRow(ref1, "r")} className="rs-arrow-btn" aria-label="Row 1 right">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        </div>
      </div>
      <div className="rs-scroll" ref={ref1}>
        {init ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />) :
          gridError ? (
            <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "16px 14px", background: "var(--hover)", borderRadius: "14px", border: "1px solid var(--border)", minWidth: "100%" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--muted)", flex: 1 }}>{gridError}</p>
              <button onClick={() => { setGridError(null); setInit(true); load(1, 0); }}
                style={{ padding: "6px 14px", borderRadius: "10px", border: "1.5px solid var(--brand)", background: "transparent", color: "var(--brand)", fontSize: "12px", fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>
                Retry
              </button>
            </div>
          ) :
            row1.map(item => <ItemCard key={item.id} item={item} userCoords={userCoords} />)
        }
        {more1 && !init && !gridError && <div ref={s1} style={{ minWidth: "40px", flexShrink: 0 }}>{fetch1 && <SkeletonCard />}</div>}
      </div>

      {/* Row 2 — appears when Row 1 has at least 10 items */}
      {!init && row1.length >= 10 && (
        <>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px", margin: "16px 0 8px" }}>
            <button onClick={() => slideRow(ref2, "l")} className="rs-arrow-btn" aria-label="Row 2 left">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
            <button onClick={() => slideRow(ref2, "r")} className="rs-arrow-btn" aria-label="Row 2 right">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          </div>
          <div className="rs-scroll" ref={ref2}>
            {row2.length === 0
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
              : row2.map(item => <ItemCard key={item.id} item={item} userCoords={userCoords} />)}
            {more2 && row2.length > 0 && <div ref={s2} style={{ minWidth: "40px", flexShrink: 0 }}>{fetch2 && <SkeletonCard />}</div>}
          </div>
        </>
      )}
    </div>
  );
}

// ── Main export ─────────────────────────────────────────────────────────────
interface Props {
  filters?: { urgency?: string; status?: string; category?: string; nearbyKm?: number };
}

export default function RecommendedSections({ filters }: Props) {
  const userCoords = useUserLocation();
  const lat = userCoords?.lat ?? 0;
  const lng = userCoords?.lng ?? 0;

  const fp: Record<string, string> = {};
  if (filters?.category) fp.category = filters.category;
  if (filters?.urgency) fp.urgency = filters.urgency;
  if (filters?.status) fp.status = filters.status;

  const SECTIONS: SectionConfig[] = [
    {
      titleKey: "sections.recommended",
      subtitleKey: "sections.recommendedSub",
      icon: <Star size={18} strokeWidth={2} style={{ color: "#16a34a" }} />,
      cls: "rs-green",
      endpoint: "/api/items/recommendations",
      params: fp,
    },
    {
      titleKey: "sections.trending",
      subtitleKey: "sections.trendingSub",
      icon: <TrendingUp size={18} strokeWidth={2} style={{ color: "#f59e0b" }} />,
      cls: "rs-amber",
      endpoint: "/api/items/trending",
      params: fp,
    },
    {
      titleKey: "sections.newlyAdded",
      subtitleKey: "sections.newlyAddedSub",
      icon: <Sparkles size={18} strokeWidth={2} style={{ color: "#14b8a6" }} />,
      cls: "rs-teal",
      endpoint: "/api/items/new",
      params: fp,
    },
    {
      titleKey: "sections.popularExchanges",
      subtitleKey: "sections.popularExchangesSub",
      icon: <ArrowLeftRight size={18} strokeWidth={2} style={{ color: "#f43f5e" }} />,
      cls: "rs-rose",
      endpoint: "/api/items/popular",
      params: fp,
    },
  ];

  return (
    <>
      <div className="rs-stack">
        {SECTIONS.map((cfg, i) => (
          <Section key={i} cfg={cfg} userLat={lat} userLng={lng} />
        ))}
        <InfiniteGrid userLat={lat} userLng={lng} />
      </div>

      <style>{`
        .rs-stack { display:flex; flex-direction:column; gap:20px; }

        /* ── Each section: diagonal gradient dark→bright like donation grid ── */
        .rs-section { border-radius:24px; padding:20px 22px; }

        /* Recommended — green (matches donation grid exactly) */
        .rs-green {
          background: linear-gradient(135deg, rgba(187,247,208,.55) 0%, rgba(220,252,231,.35) 60%, rgba(240,253,244,.15) 100%);
          border: 1px solid rgba(22,163,74,.18);
        }
        /* Trending — amber/gold */
        .rs-amber {
          background: linear-gradient(135deg, rgba(254,215,170,.55) 0%, rgba(253,230,138,.35) 60%, rgba(255,251,235,.15) 100%);
          border: 1px solid rgba(234,88,12,.18);
        }
        /* Newly Added — teal/cyan */
        .rs-teal {
          background: linear-gradient(135deg, rgba(165,243,252,.55) 0%, rgba(207,250,254,.35) 60%, rgba(240,249,255,.15) 100%);
          border: 1px solid rgba(6,182,212,.18);
        }
        /* Popular Exchanges — rose/pink */
        .rs-rose {
          background: linear-gradient(135deg, rgba(233,213,255,.55) 0%, rgba(243,232,255,.35) 60%, rgba(250,245,255,.15) 100%);
          border: 1px solid rgba(139,92,246,.18);
        }
        /* Browse All — indigo/blue */
        .rs-grid-section {
          border-radius: 24px; padding: 20px 22px;
          background: linear-gradient(135deg, rgba(199,210,254,.55) 0%, rgba(224,231,255,.35) 60%, rgba(238,242,255,.15) 100%);
          border: 1px solid rgba(99,102,241,.18);
        }

        .rs-header   { display:flex; align-items:center; gap:12px; margin-bottom:16px; }
        .rs-icon-wrap {
          width:36px; height:36px; border-radius:12px;
          background:rgba(255,255,255,.7); border:1px solid rgba(0,0,0,.08);
          display:flex; align-items:center; justify-content:center; flex-shrink:0;
          backdrop-filter:blur(4px); box-shadow:0 1px 4px rgba(0,0,0,.06);
        }
        .rs-title { font-size:17px; font-weight:800; color:var(--text); margin:0 0 2px; }
        .rs-sub   { font-size:12px; color:var(--muted); margin:0; font-weight:500; }
        /* Dark mode: light text on tinted dark bg */
        .dark .rs-section .rs-title, .dark .rs-grid-section .rs-title { color:#f1f5f9; }
        .dark .rs-section .rs-sub,   .dark .rs-grid-section .rs-sub   { color:rgba(241,245,249,.55); }

        .rs-scroll {
          display:flex; gap:14px; overflow-x:auto; padding-bottom:8px;
          scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch;
          scrollbar-width:none;
        }
        .rs-scroll::-webkit-scrollbar { display:none; }

        .rs-card-link { text-decoration:none; flex-shrink:0; width:200px; scroll-snap-align:start; display:block; }
        .rs-card {
          background:var(--card); border:1px solid var(--border);
          border-radius:16px; overflow:hidden;
          transition:transform .2s, box-shadow .2s; height:100%;
          display:flex; flex-direction:column;
        }
        .rs-card-link:hover .rs-card { transform:translateY(-3px); box-shadow:0 10px 28px rgba(0,0,0,.12); }
        .rs-card-link:hover .rs-img  { transform:scale(1.07); }
        .rs-img-wrap { height:155px; position:relative; overflow:hidden; background:var(--skeleton); flex-shrink:0; }
        .rs-img      { width:100%; height:100%; object-fit:cover; display:block; transition:transform .35s ease; }
        .rs-no-img   { height:100%; display:flex; align-items:center; justify-content:center; }

        .rs-status-badge { position:absolute; top:8px; left:8px; display:inline-flex; align-items:center; padding:3px 8px; border-radius:100px; font-size:10px; font-weight:700; }
        .rs-urgent-badge { position:absolute; top:8px; right:8px; background:#fff1f2; color:#be123c; padding:3px 7px; border-radius:100px; font-size:10px; font-weight:700; letter-spacing:.2px; }
        .rs-dist-badge   { position:absolute; bottom:8px; left:8px; background:rgba(0,0,0,.6); color:white; padding:3px 8px; border-radius:100px; font-size:10px; font-weight:700; backdrop-filter:blur(4px); display:flex; align-items:center; }

        .rs-body { padding:10px 12px; flex:1; display:flex; flex-direction:column; gap:3px; }
        .rs-cat  { font-size:9px; font-weight:900; color:var(--brand); text-transform:uppercase; letter-spacing:.6px; margin:0; }
        .rs-title-card { font-size:13px; font-weight:700; color:var(--text); margin:0; flex:1; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .rs-meta { display:flex; align-items:center; gap:8px; margin-top:4px; }
        .rs-cond  { font-size:10px; color:var(--muted); }
        .rs-views { font-size:10px; color:var(--muted); margin-left:auto; display:flex; align-items:center; }

        .rs-skeleton-card { pointer-events:none; }
        .rs-skel-img { height:155px !important; animation:rsSkel 1.4s ease infinite; background:linear-gradient(90deg, var(--skeleton) 25%, var(--skeleton2,#e5e7eb) 50%, var(--skeleton) 75%) !important; background-size:200% !important; }
        .rs-skel-line { border-radius:6px; background:var(--skeleton); animation:rsSkel 1.4s ease infinite; }
        @keyframes rsSkel { 0%,100%{opacity:.7} 50%{opacity:.35} }

        /* ── Dark mode grid backgrounds ── */
        .dark .rs-green  { background: linear-gradient(135deg, rgba(20,83,45,.55) 0%, rgba(21,128,61,.35) 60%, rgba(22,163,74,.10) 100%) !important; border-color: rgba(34,197,94,.18) !important; }
        .dark .rs-amber  { background: linear-gradient(135deg, rgba(120,53,15,.55) 0%, rgba(161,98,7,.35) 60%, rgba(217,119,6,.10) 100%) !important; border-color: rgba(251,191,36,.18) !important; }
        .dark .rs-teal   { background: linear-gradient(135deg, rgba(12,74,110,.55) 0%, rgba(7,89,133,.35) 60%, rgba(6,182,212,.10) 100%) !important; border-color: rgba(34,211,238,.18) !important; }
        .dark .rs-rose   { background: linear-gradient(135deg, rgba(88,28,135,.55) 0%, rgba(109,40,217,.35) 60%, rgba(139,92,246,.10) 100%) !important; border-color: rgba(167,139,250,.18) !important; }
        .dark .rs-grid-section { background: linear-gradient(135deg, rgba(30,27,75,.55) 0%, rgba(49,46,129,.35) 60%, rgba(99,102,241,.10) 100%) !important; border-color: rgba(129,140,248,.18) !important; }

        /* Dark mode icon wrap + arrow buttons */
        .dark .rs-icon-wrap { background:rgba(255,255,255,.1) !important; border-color:rgba(255,255,255,.15) !important; }
        .dark .rs-arrow-btn { background:rgba(255,255,255,.1) !important; border-color:rgba(255,255,255,.15) !important; color:rgba(255,255,255,.8) !important; }
        .dark .rs-arrow-btn:hover { background:rgba(255,255,255,.2) !important; border-color:rgba(255,255,255,.3) !important; color:#fff !important; }


        .rs-grid-header  { display:flex; align-items:center; gap:12px; margin-bottom:16px; }
        .rs-arrow-btn {
          width:28px; height:28px; border-radius:8px;
          border:1px solid rgba(0,0,0,.12); background:rgba(255,255,255,.65);
          display:flex; align-items:center; justify-content:center;
          cursor:pointer; color:var(--text); flex-shrink:0;
          transition:background .15s, border-color .15s;
          backdrop-filter:blur(4px);
        }
        .rs-arrow-btn:hover { background:rgba(255,255,255,.9); border-color:rgba(0,0,0,.2); }
        .rs-arrow-btn:active { transform:scale(.92); }
        .rs-row-label { font-size:10px; font-weight:800; color:var(--muted); text-transform:uppercase; letter-spacing:.8px; margin:0 0 10px; }

        @media (max-width:600px) {
          .rs-card-link { width:170px; }
          .rs-img-wrap  { height:130px; }
          .rs-section   { padding:16px 14px; border-radius:18px; }
        }
      `}</style>
    </>
  );
}
