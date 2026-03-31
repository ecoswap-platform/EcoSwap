"use client";

import React from "react";
import ItemCard from "./ItemCard";
import { useLanguage } from "@/providers/language.context";
import ItemCardSkeleton from "./ItemCardSkeleton";

// Section headers — backgrounds use semi-transparent overlays that work in both modes
const SECTION_ICONS: Record<string, React.ReactNode> = {
  green:  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  amber:  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  blue:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  rose:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>,
};
const SECTION_KEYS = [
  { titleKey:"sections.recommended",      subtitleKey:"sections.recommendedSub",      iconKey:"green", cls:"ig-sec-green"  },
  { titleKey:"sections.trending",         subtitleKey:"sections.trendingSub",         iconKey:"amber", cls:"ig-sec-amber"  },
  { titleKey:"sections.newlyAdded",       subtitleKey:"sections.newlyAddedSub",       iconKey:"blue",  cls:"ig-sec-blue"   },
  { titleKey:"sections.popularExchanges", subtitleKey:"sections.popularExchangesSub", iconKey:"rose",  cls:"ig-sec-rose"   },
];

const CHUNK_SIZE = 6;
function chunk<T>(arr: T[], size: number): T[][] {
  return arr.reduce<T[][]>((acc, _, i) => {
    if (i % size === 0) acc.push(arr.slice(i, i + size));
    return acc;
  }, []);
}

interface Props {
  items?: any[];
  loading?: boolean;
  sectionOffset?: number;
}

export default function ItemGrid({ items, loading, sectionOffset = 0 }: Props) {
  const { t } = useLanguage();
  const SECTIONS = SECTION_KEYS.map(s => ({ ...s, title: t(s.titleKey), subtitle: t(s.subtitleKey) }));

  if (loading) {
    return (
      <div className="ig-stack">
        {SECTIONS.slice(0, 2).map((sec, idx) => (
          <section key={idx} className={`ig-section ${sec.cls}`}>
            <div className="ig-sec-header">
              <div className="ig-sec-icon">{SECTION_ICONS[(sec as any).iconKey ?? "green"]}</div>
              <div>
                <div style={{ height:"16px", width:"160px", borderRadius:"8px", background:"var(--skeleton-on-section)", marginBottom:"6px" }} />
                <div style={{ height:"12px", width:"110px", borderRadius:"6px", background:"var(--skeleton-on-section)" }} />
              </div>
            </div>
            <div className="ig-row">
              {Array.from({ length: 5 }).map((_, i) => <ItemCardSkeleton key={i} />)}
            </div>
          </section>
        ))}
        <style>{igStyles}</style>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <>
        <div className="ig-empty">
          <div style={{ display:"flex", justifyContent:"center", marginBottom:"12px", opacity:.25 }}><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 8C8 10 5.9 16.17 3.82 19.36"/><path d="M21 3L3 21"/><path d="M17 8C17 8 17.5 3 12 3s-5 5-5 5v1"/></svg></div>
          <p style={{ fontSize:"15px", fontWeight:700, color:"var(--text)", margin:"0 0 6px" }}>No items found</p>
          <p style={{ fontSize:"13px", color:"var(--muted)", margin:0 }}>Try adjusting your filters or search terms.</p>
        </div>
        <style>{igStyles}</style>
      </>
    );
  }

  const rows = chunk(items, CHUNK_SIZE);

  return (
    <>
      <div className="ig-stack">
        {rows.map((row, idx) => {
          const sec = SECTIONS[(idx + sectionOffset) % SECTIONS.length];
          return (
            <section key={idx} className={`ig-section ${sec.cls}`}>
              <div className="ig-sec-header">
                <div className="ig-sec-icon">{SECTION_ICONS[(sec as any).iconKey ?? "green"]}</div>
                <div>
                  <h2 className="ig-sec-title">{sec.title}</h2>
                  <p className="ig-sec-sub">{sec.subtitle}</p>
                </div>
              </div>
              <div className="ig-row" style={{ scrollbarWidth:"none" }}>
                {row.map(item => (
                  <div key={item.id} style={{ width:"210px", flexShrink:0, scrollSnapAlign:"start" }}>
                    <ItemCard item={item} />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <style>{igStyles}</style>
    </>
  );
}

const igStyles = `
  .ig-stack { display:flex; flex-direction:column; gap:20px; }

  /* Section base */
  .ig-section { border-radius:24px; padding:20px 22px; }

  /* Each section uses a subtle tinted background that adapts to dark mode */
  .ig-sec-green  { background:var(--section-green,  rgba(22,163,74,.1));  border:1px solid var(--section-green-border,  rgba(22,163,74,.18)); }
  .ig-sec-amber  { background:var(--section-amber,  rgba(245,158,11,.1)); border:1px solid var(--section-amber-border,  rgba(245,158,11,.18)); }
  .ig-sec-blue   { background: var(--section-blue, rgba(59,130,246,0.08));border: var(--section-blue-border, rgba(59,130,246,0.18));}
  .ig-sec-rose   { background:var(--section-rose,   rgba(244, 63,94,.1)); border:1px solid var(--section-rose-border,   rgba(244, 63,94,.18)); }

  .ig-sec-header { display:flex; align-items:center; gap:12px; margin-bottom:16px; }
  .ig-sec-icon   { width:36px; height:36px; border-radius:12px; background:rgba(255,255,255,.15); display:flex; align-items:center; justify-content:center; font-size:18px; flex-shrink:0; }
  .ig-sec-title  { font-size:17px; font-weight:800; color:var(--text); margin:0 0 2px; line-height:1.2; }
  .ig-sec-sub    { font-size:12px; color:var(--muted); margin:0; font-weight:500; }

  .ig-row {
    display:flex; gap:14px;
    overflow-x:auto; padding-bottom:4px;
    scroll-snap-type:x mandatory;
  }
  .ig-row::-webkit-scrollbar { display:none; }

  .ig-empty {
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    padding:80px 20px; text-align:center;
  }

  /* Skeleton shimmer color inside colored sections */
  .ig-section .ig-sec-header div[style*="background:var(--skeleton"] {
    background: rgba(255,255,255,.18) !important;
  }
  --skeleton-on-section: rgba(255,255,255,.18);
`;