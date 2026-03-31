"use client";

import { useRouter } from "next/navigation";

import { useLanguage } from "@/providers/language.context";
import { useUserContext } from "@/providers/user.context";
import { useEffect, useState } from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/navbar/Navbar";
import DonationCampaignCard from "@/components/donations/DonationCampaignCard";


export default function DonationsPage() {
    const { t } = useLanguage();
    const router = useRouter();
    const CATEGORY_LIST_D = [t("search2.allCategory"), "General","Clothes","Food","Electronics","Books","Furniture","Toys","Vehicles","Kitchen","Tools","Medical","Stationery","Sports","Other"];
    const { authState } = useUserContext();
    const handleNewCampaign = () => {
      if (authState === "out") { router.push("/login?redirectTo=/donations/new"); return; }
      router.push("/donations/new");
    };
    const URGENCY_OPTIONS = [
        { value: "", label: t("donations.allUrgency") },
        { value: "high", label: t("donations.high") },
        { value: "medium", label: t("donations.medium") },
        { value: "low", label: t("donations.low") },
    ];
  const [campaigns, setCampaigns] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [urgency, setUrgency] = useState("");
    const [searchInput, setSearchInput] = useState("");

    const fetchCampaigns = async () => {
        setLoading(true);
        const params = new URLSearchParams({ status: "active" });
        if (category) params.set("category", category);
        if (urgency) params.set("urgency", urgency);
        if (search) params.set("search", search);

        const res = await fetch(`/api/donations?${params.toString()}`, { cache: "no-store" });
        const data = await res.json();
        setCampaigns(Array.isArray(data) ? data : []);
        setLoading(false);
    };

    useEffect(() => { fetchCampaigns(); }, [category, urgency, search]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearch(searchInput.trim());
    };

    // Skeletons
    const skeletons = Array.from({ length: 8 });

    return (
        <div className="min-h-screen flex flex-col bg-(--bg)">
            <Navbar />

            {/* ── Page Hero ──────────────────────────────────────────────────────── */}
            <section className="bg-(--card) border-b border-(--border) py-10 px-4">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
                    <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-widest text-(--brand) mb-1">
                            Donation Campaigns
                        </p>
                        <h1 className="text-2xl sm:text-3xl font-black text-(--text) leading-tight">
                            Give what you can.
                            <span className="block text-(--muted) font-semibold text-lg sm:text-xl mt-1">
                                Browse open donation requests below.
                            </span>
                        </h1>
                    </div>
                    <button onClick={handleNewCampaign} style={{display:"inline-flex",alignItems:"center",gap:"8px",padding:"12px 20px",borderRadius:"16px",background:"#111827",color:"white",fontSize:"14px",fontWeight:700,border:"none",cursor:"pointer",boxShadow:"0 2px 12px rgba(0,0,0,.18)",transition:"all .15s"}}>+ Post a Campaign</button>
                </div>
            </section>

            {/* ── Filters ────────────────────────────────────────────────────────── */}
            <div className="border-b border-(--border) bg-(--card) shadow-[0_1px_4px_var(--shadow)]">
                <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row gap-3 items-start sm:items-center">

                    {/* Search — intentionally a div, not a form, to avoid nested form hydration errors */}
                    <div className="flex gap-2 w-full sm:w-72">
                        <input
                            type="text"
                            placeholder="Search campaigns…"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleSearch(e as any)}
                            className="
                flex-1 px-3.5 py-2 rounded-xl text-sm font-medium
                bg-(--input-bg) border border-(--input-border)
                text-(--text) placeholder:text-(--muted2)
                outline-none focus:border-(--brand) transition-colors
              "
                        />
                        <button
                            type="button"
                            onClick={() => setSearch(searchInput.trim())}
                            className="
                px-3.5 py-2 rounded-xl text-sm font-bold
                bg-gray-900 text-white
                hover:bg-black transition-colors
              "
                        >
                            Go
                        </button>
                    </div>

                    {/* Urgency select */}
                    <select
                        value={urgency}
                        onChange={(e) => setUrgency(e.target.value)}
                        className="
              px-3.5 py-2 rounded-xl text-sm font-semibold
              bg-(--input-bg) border border-(--input-border)
              text-(--text) outline-none
              focus:border-(--brand) transition-colors cursor-pointer
            "
                    >
                        {URGENCY_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>

                {/* Category chips */}
                <div className="max-w-5xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-hide">
                    {CATEGORY_LIST_D.map((cat) => {
                        const active = (cat === t("search2.allCategory") && !category) || cat === category;
                        return (
                            <button
                                key={cat}
                                onClick={() => setCategory(cat === t("search2.allCategory") ? "" : cat)}
                                className={`
                  shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-bold
                  border transition-colors duration-150
                  ${active
                                        ? "bg-gray-900 text-white border-gray-900"
                                        : "bg-(--card) text-(--text) border-(--border) hover:border-gray-900"
                                    }
                `}
                            >
                                {cat}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Main Content ───────────────────────────────────────────────────── */}
            <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">

                {/* Result count */}
                {!loading && (
                    <p className="text-[12px] font-bold text-(--muted) mb-5 uppercase tracking-wide">
                        {campaigns.length === 0
                            ? "No campaigns found"
                            : `${campaigns.length} campaign${campaigns.length !== 1 ? "s" : ""} found`}
                        {(category || urgency || search) && (
                            <button
                                onClick={() => { setCategory(""); setUrgency(""); setSearch(""); setSearchInput(""); }}
                                className="ml-3 text-(--brand) hover:underline font-bold normal-case tracking-normal"
                            >
                                Clear filters
                            </button>
                        )}
                    </p>
                )}

                {/* Grid */}
                {loading ? (
                    <div className="dc-mobile-grid">
                        {skeletons.map((_, i) => (
                            <div key={i} style={{ borderRadius:"16px", overflow:"hidden", border:"1px solid var(--border)", background:"var(--card)", minWidth:"220px", flexShrink:0, scrollSnapAlign:"start" }}>
                                <div style={{ height:"176px", background:"var(--skeleton)", animation:"pulse 1.5s ease infinite" }} />
                                <div style={{ padding:"14px", display:"flex", flexDirection:"column", gap:"8px" }}>
                                    <div style={{ height:"11px", width:"64px", borderRadius:"100px", background:"var(--skeleton)" }} />
                                    <div style={{ height:"14px", width:"100%", borderRadius:"100px", background:"var(--skeleton)" }} />
                                    <div style={{ height:"11px", width:"60%", borderRadius:"100px", background:"var(--skeleton)" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 gap-4">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.2}}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
                        <p className="text-lg font-bold text-(--text)">No campaigns yet</p>
                        <p className="text-sm text-(--muted) text-center max-w-xs">
                            Be the first to post a donation campaign and let the community help.
                        </p>
                        <button onClick={handleNewCampaign} style={{display:"inline-flex",alignItems:"center",gap:"8px",padding:"12px 20px",borderRadius:"16px",background:"#111827",color:"white",fontSize:"14px",fontWeight:700,border:"none",cursor:"pointer",boxShadow:"0 2px 12px rgba(0,0,0,.18)",transition:"all .15s"}}>+ Post a Campaign</button>
                    </div>
                ) : (
                    <>
                    {/* Desktop: grid | Mobile: horizontal scroll with min 5 cards visible */}
                    <div className="dc-grid-desktop">
                        {campaigns.map((c) => (
                            <DonationCampaignCard key={c.id} campaign={c} />
                        ))}
                    </div>
                    <div className="dc-scroll-mobile">
                        {campaigns.map((c) => (
                            <div key={c.id} className="dc-scroll-item">
                                <DonationCampaignCard campaign={c} />
                            </div>
                        ))}
                    </div>
                    <style>{`
                        /* Desktop grid */
                        .dc-grid-desktop {
                            display: grid;
                            grid-template-columns: repeat(4,1fr);
                            gap: 20px;
                        }
                        .dc-scroll-mobile { display: none; }
                        @media (max-width:1024px) { .dc-grid-desktop { grid-template-columns:repeat(3,1fr); gap:16px; } }
                        @media (max-width:768px)  { .dc-grid-desktop { grid-template-columns:repeat(2,1fr); gap:14px; } }

                        /* Mobile: horizontal scroll carousel — exactly 1.6 cards visible so user knows to scroll */
                        @media (max-width:640px) {
                            .dc-grid-desktop { display: none; }
                            .dc-scroll-mobile {
                                display: flex;
                                overflow-x: auto;
                                gap: 12px;
                                padding: 4px 2px 12px;
                                scroll-snap-type: x mandatory;
                                -webkit-overflow-scrolling: touch;
                                scrollbar-width: none;
                            }
                            .dc-scroll-mobile::-webkit-scrollbar { display: none; }
                            .dc-scroll-item {
                                flex: 0 0 calc(50vw - 24px);
                                min-width: 150px;
                                max-width: 220px;
                                scroll-snap-align: start;
                            }
                            .dc-scroll-item .dc-img-wrap { height: 120px !important; }
                            .dc-scroll-item .dc-body { padding: 10px 10px 8px !important; }
                            .dc-scroll-item .dc-title { font-size: 12px !important; }
                            .dc-scroll-item .dc-desc { display: none !important; }
                        }
                    `}</style>
                    </>
                )}
            </main>
            <Footer />
        </div>
    );
}