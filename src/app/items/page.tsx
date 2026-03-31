"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserLocation, haversineKm } from "@/hooks/useUserLocation";

import Footer from "@/components/Footer";
import Navbar from "@/components/navbar/Navbar";
import SearchBar from "@/components/filters/SearchBar";
import CategoryBar from "@/components/filters/CategoryBar";
import ItemFilters from "@/components/filters/ItemFilters";
import HeroBanner from "@/components/items/HeroBanner";
import SwapCtaBanner from "@/components/items/SwapCtaBanner";
import TrustStrip from "@/components/items/TrustStrip";
import ItemsToolbar from "@/components/items/ItemsToolbar";
import CampaignRow from "@/components/items/CampaignRow";
import RecommendedSections from "@/components/items/RecommendedSection";
import ItemCard from "@/components/items/ItemCard";
import ItemCardSkeleton from "@/components/items/ItemCardSkeleton";
import NeedMatchSection from "@/components/items/NeedMatchSection";

export default function ItemsPage() {
  const router = useRouter();
  const userCoords = useUserLocation();

  const [filters, setFilters] = useState<any>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filtered search state — only used when filters are active
  const [searchItems, setSearchItems] = useState<any[]>([]);
  const [searchLoad, setSearchLoad] = useState(false);
  const [sort, setSort] = useState("newest");

  const handleSearch = (value: string) => {
    if (!value.trim()) return;
    router.push(`/search?q=${encodeURIComponent(value.trim())}`);
  };

  // Detect if any filter is active (beyond nearbyKm which is client-side)
  const hasActiveFilters = !!(
    filters.urgency || filters.status || filters.category ||
    filters.condition || (filters.nearbyKm && filters.nearbyKm > 0)
  );

  // Fetch filtered items when filters change
  useEffect(() => {
    if (!hasActiveFilters) { setSearchItems([]); return; }
    const run = async () => {
      setSearchLoad(true);
      const params = new URLSearchParams();
      if (filters.category) params.append("category", filters.category);
      if (filters.urgency) params.append("urgency", filters.urgency);
      if (filters.condition) params.append("condition", filters.condition); // passed as-is, API uses ilike
      if (filters.status) params.append("status", filters.status.toLowerCase());
      params.append("sort", sort);
      const res = await fetch(`/api/items?${params}`, { cache: "no-store" });
      const data = await res.json();
      let list = Array.isArray(data) ? data : data.items ?? [];

      // Client-side distance filter
      const km = filters.nearbyKm as number | undefined;
      if (km && km > 0 && userCoords) {
        list = list.filter((item: any) => {
          if (!item.latitude || !item.longitude) return false;
          return haversineKm(userCoords.lat, userCoords.lng, item.latitude, item.longitude) <= km;
        });
      }
      setSearchItems(list);
      setSearchLoad(false);
    };
    run();
  }, [filters, sort, hasActiveFilters, userCoords]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  const nearbyKm = filters.nearbyKm as number | undefined;
  const activeFilterChips = [
    ...(filters.urgency ? [{ label: `${filters.urgency.charAt(0).toUpperCase() + filters.urgency.slice(1)} Urgency`, onRemove: () => setFilters((p: any) => ({ ...p, urgency: undefined })) }] : []),
    ...(filters.status ? [{ label: filters.status, onRemove: () => setFilters((p: any) => ({ ...p, status: undefined })) }] : []),
    ...(filters.category ? [{ label: filters.category.charAt(0).toUpperCase() + filters.category.slice(1), onRemove: () => setFilters((p: any) => ({ ...p, category: undefined })) }] : []),
    ...(filters.condition ? [{ label: filters.condition, onRemove: () => setFilters((p: any) => ({ ...p, condition: undefined })) }] : []),
    ...(nearbyKm && nearbyKm > 0 ? [{ label: `Within ${nearbyKm} km`, onRemove: () => setFilters((p: any) => ({ ...p, nearbyKm: undefined })) }] : []),
  ];
  const activeFilterCount = activeFilterChips.length;

  return (
    <>
      <style>{`
        .ip-root   { display:flex; min-height:100vh; flex-direction:column; background:var(--bg); }
        .ip-layout { display:flex; flex:1; gap:24px; max-width:1536px; width:100%; margin:0 auto; padding:24px 16px; }
        .ip-sidebar { width:240px; flex-shrink:0; display:none; }
        .ip-sidebar-inner { position:sticky; top:80px; }
        .ip-content { flex:1; min-width:0; }
        .ip-mobile-search { position:sticky; top:64px; z-index:40; background:var(--card); border-bottom:1px solid var(--border); padding:10px 16px; box-shadow:0 2px 8px var(--shadow); }
        .ip-mobile-toolbar { display:flex; align-items:center; gap:12px; margin-bottom:16px; }
        .ip-filter-btn { display:flex; align-items:center; gap:8px; padding:9px 16px; border-radius:12px; border:1px solid var(--border); background:var(--card); font-size:13px; font-weight:700; color:var(--text); cursor:pointer; position:relative; transition:border-color .15s; }
        .ip-filter-btn:hover { border-color:var(--brand); color:var(--brand); }
        .ip-filter-count { width:18px; height:18px; border-radius:50%; background:var(--brand); color:white; font-size:10px; font-weight:800; display:flex; align-items:center; justify-content:center; }
        .ip-sort-select { flex:1; height:40px; border-radius:12px; border:1px solid var(--border); background:var(--card); color:var(--text); font-size:13px; font-weight:600; padding:0 12px; outline:none; cursor:pointer; }
        .ip-sort-select:focus { border-color:var(--brand); }
        .ip-overlay { position:fixed; inset:0; z-index:50; background:rgba(0,0,0,.5); backdrop-filter:blur(4px); transition:opacity .3s; }
        .ip-overlay.open  { opacity:1; pointer-events:auto; }
        .ip-overlay.closed { opacity:0; pointer-events:none; }
        .ip-drawer { position:fixed; left:0; top:0; bottom:0; z-index:50; width:82vw; max-width:340px; background:var(--card); box-shadow:0 0 40px var(--shadow-lg); display:flex; flex-direction:column; transition:transform .3s ease-out; }
        .ip-drawer.open   { transform:translateX(0); }
        .ip-drawer.closed { transform:translateX(-100%); }
        .ip-drawer-header { display:flex; align-items:center; justify-content:space-between; padding:14px 20px; border-bottom:1px solid var(--border); }
        .ip-drawer-back   { width:32px; height:32px; border-radius:10px; background:var(--hover); border:none; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--text); font-size:14px; }
        .ip-drawer-title  { font-size:15px; font-weight:800; color:var(--text); }
        .ip-drawer-clear  { font-size:12px; font-weight:700; color:var(--brand); background:none; border:none; cursor:pointer; }
        .ip-drawer-body   { flex:1; overflow-y:auto; padding:16px 20px; }
        .ip-drawer-footer { padding:14px 20px; border-top:1px solid var(--border); }
        .ip-drawer-apply  { width:100%; padding:14px; border-radius:16px; border:none; background:linear-gradient(135deg,#16a34a,#166534); color:white; font-size:14px; font-weight:800; cursor:pointer; }

        /* Filtered results grid */
        .ip-filter-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:16px; margin-top:8px; }

        @media (min-width:1024px) {
          .ip-sidebar { display:block; }
          .ip-mobile-toolbar { display:none; }
          /* Hide the below-navbar search bar at ≥1024px — the navbar has it instead */
          .ip-mobile-search  { display:none; }
        }
        @media (max-width:600px) {
          .ip-filter-grid { grid-template-columns:repeat(2,1fr); gap:10px; }
        }
      `}</style>

      <div className="ip-root">
        <Navbar centerContent={<SearchBar onSearch={handleSearch} />} />

        <div className="ip-mobile-search">
          <SearchBar onSearch={handleSearch} />
        </div>

        <HeroBanner />

        <CategoryBar
          activeCategory={filters.category}
          onCategorySelect={(category) => setFilters((p: any) => ({ ...p, category }))}
        />

        <div className="ip-layout">
          {/* Sidebar */}
          <aside className="ip-sidebar">
            <div className="ip-sidebar-inner">
              <ItemFilters onFilterChange={(f) => setFilters((p: any) => ({ ...p, ...f }))} />
            </div>
          </aside>

          {/* Main content */}
          <div className="ip-content">

            {/* Mobile toolbar */}
            <div className="ip-mobile-toolbar">
              <button className="ip-filter-btn" onClick={() => setDrawerOpen(true)}>
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M7 8h10M11 12h2M9 16h6" />
                </svg>
                Filters
                {activeFilterCount > 0 && <span className="ip-filter-count">{activeFilterCount}</span>}
              </button>
              <select className="ip-sort-select" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="newest">Newest First</option>
                <option value="urgent">Most Urgent</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>

            {/* 🎯 ML-Powered Need-Match Section */}
            {!hasActiveFilters && <NeedMatchSection />}

            {/* ── When filters active: show filtered grid ── */}
            {hasActiveFilters ? (
              <>
                <ItemsToolbar
                  resultCount={searchItems.length}
                  activeFilters={activeFilterChips}
                  sortValue={sort}
                  onSortChange={setSort}
                />
                {searchLoad ? (
                  <div className="ip-filter-grid">
                    {Array.from({ length: 8 }).map((_, i) => <ItemCardSkeleton key={i} />)}
                  </div>
                ) : searchItems.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "80px 20px" }}>
                    <div style={{ fontSize: "52px", marginBottom: "12px", opacity: .3 }}>🌿</div>
                    <p style={{ fontSize: "15px", fontWeight: 700, color: "var(--text)" }}>No items found</p>
                    <p style={{ fontSize: "13px", color: "var(--muted)" }}>Try adjusting your filters.</p>
                    <button onClick={() => setFilters({})} style={{ marginTop: "16px", padding: "10px 24px", borderRadius: "12px", background: "var(--brand)", color: "white", border: "none", fontWeight: 700, cursor: "pointer", fontSize: "13px" }}>
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="ip-filter-grid">
                    {searchItems.map(item => <ItemCard key={item.id} item={item} />)}
                  </div>
                )}
              </>
            ) : (
              /* ── No filters: show recommendation engine sections ── */
              <>
                <RecommendedSections filters={filters} />
                <div style={{ marginTop: "28px" }}>
                  <SwapCtaBanner />
                </div>
                <div style={{ marginTop: "28px" }}>
                  <CampaignRow />
                </div>
              </>
            )}
          </div>
        </div>

        <TrustStrip />
      </div>

      {/* Drawer overlay */}
      <div className={`ip-overlay ${drawerOpen ? "open" : "closed"}`} onClick={() => setDrawerOpen(false)} />

      {/* Filter Drawer */}
      <div className={`ip-drawer ${drawerOpen ? "open" : "closed"}`}>
        <div className="ip-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button className="ip-drawer-back" onClick={() => setDrawerOpen(false)}>‹</button>
            <span className="ip-drawer-title">
              Filters
              {activeFilterCount > 0 && <span className="ip-filter-count" style={{ marginLeft: "8px" }}>{activeFilterCount}</span>}
            </span>
          </div>
          {activeFilterCount > 0 && (
            <button className="ip-drawer-clear" onClick={() => setFilters({})}>Clear all</button>
          )}
        </div>
        <div className="ip-drawer-body">
          <ItemFilters onFilterChange={(f) => setFilters((p: any) => ({ ...p, ...f }))} />
        </div>
        <div className="ip-drawer-footer">
          <button className="ip-drawer-apply" onClick={() => setDrawerOpen(false)}>
            {hasActiveFilters ? `Show ${searchItems.length} Results →` : "Apply →"}
          </button>
        </div>
      </div>
      <Footer />
    </>
  );
}
