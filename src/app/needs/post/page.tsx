"use client";

import { useState, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import { Sparkles, ArrowLeft } from "lucide-react";
import type { PickedLocation } from "@/components/maps/LocationPickerMap";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";
import { useEffect } from "react";

const LocationPickerMap = lazy(() => import("@/components/maps/LocationPickerMap"));

export default function PostNeedPage() {
    const router = useRouter();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("Furniture");
    const [location, setLocation] = useState<PickedLocation | null>(null);
    const [showMap, setShowMap] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { authState } = useUserContext();

    useEffect(() => {
        if (authState === "out") {
            router.replace("/login?redirectTo=/needs/post");
        }
    }, [authState, router]);

    if (authState === "checking") {
        return <EcoSwapLoading />;
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!location) {
            setError("Please select a location on the map.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            const res = await fetch("/api/needs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    description,
                    category,
                    latitude: location.lat,
                    longitude: location.lng,
                    locationLabel: location.label || "Nearby",
                    radiusKm: 100,
                }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to post need");

            router.push("/items?posted_need=true");
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="pn-root">
            <Navbar />

            <main className="pn-container">
                <button onClick={() => router.back()} className="pn-back">
                    <ArrowLeft size={16} /> Back
                </button>

                <div className="pn-card">
                    <div className="pn-header">
                        <div className="pn-icon-circle">
                            <Sparkles size={24} />
                        </div>
                        <h1 className="pn-title">What are you looking for?</h1>
                        <p className="pn-subtitle">Our ML engine will find the best matches near you.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="pn-form">
                        <div className="pn-field">
                            <label className="pn-label">I am looking for...</label>
                            <input
                                type="text"
                                className="pn-input"
                                placeholder="e.g. Vintage bicycle, Ergonomic chair, etc."
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                required
                            />
                        </div>

                        <div className="pn-field">
                            <label className="pn-label">Category</label>
                            <select
                                className="pn-input"
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            >
                                <option>Furniture</option>
                                <option>Electronics</option>
                                <option>Clothing</option>
                                <option>Home & Garden</option>
                                <option>Sporting Goods</option>
                                <option>Collectibles</option>
                                <option>Other</option>
                            </select>
                        </div>

                        <div className="pn-field">
                            <label className="pn-label">Description (Optional)</label>
                            <textarea
                                className="pn-input pn-area"
                                placeholder="Mention specific details like condition, color, or age..."
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>

                        <div className="pn-field">
                            <label className="pn-label">Pickup Location</label>
                            {!showMap ? (
                                <button
                                    type="button"
                                    onClick={() => setShowMap(true)}
                                    className="pn-map-trigger"
                                >
                                    <MapPinIcon size={18} /> Set location on map
                                </button>
                            ) : (
                                <div className="pn-map-wrap">
                                    <div className="pn-map-header">
                                        <span>Tap map or search for your area</span>
                                        <button type="button" onClick={() => { setShowMap(false); setLocation(null); }}>✕</button>
                                    </div>
                                    <Suspense fallback={<div className="pn-map-loading">Loading map...</div>}>
                                        <LocationPickerMap onLocationPick={(loc) => setLocation(loc)} />
                                    </Suspense>
                                </div>
                            )}

                            {location && !showMap && (
                                <div className="pn-loc-chip">
                                    <MapPinIcon size={14} />
                                    <span className="pn-loc-text">{location.label}</span>
                                    <button type="button" onClick={() => setLocation(null)}>✕</button>
                                </div>
                            )}
                        </div>

                        {error && <div className="pn-error">{error}</div>}

                        <button type="submit" className="pn-submit" disabled={loading}>
                            {loading ? "Posting..." : "Post My Need →"}
                        </button>
                    </form>
                </div>
            </main>

            <Footer />

            <style jsx>{`
        .pn-root { background: var(--bg); min-height: 100vh; }
        .pn-container { max-width: 600px; margin: 0 auto; padding: 40px 20px 80px; }
        .pn-back { background: none; border: none; color: var(--muted); font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px; cursor: pointer; margin-bottom: 24px; transition: color 0.2s; }
        .pn-back:hover { color: var(--brand); }
        .pn-card { background: var(--card); border: 1px solid var(--border); border-radius: 32px; padding: 40px; box-shadow: 0 4px 30px var(--shadow-lg); }
        .pn-header { text-align: center; margin-bottom: 40px; }
        .pn-icon-circle { width: 64px; height: 64px; border-radius: 22px; background: linear-gradient(135deg, var(--brand), #166534); color: white; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; box-shadow: 0 8px 24px rgba(22, 163, 74, 0.3); }
        .pn-title { font-size: 24px; font-weight: 800; color: var(--text); margin: 0; letter-spacing: -0.02em; }
        .pn-subtitle { font-size: 14px; color: var(--muted); margin: 8px 0 0; }
        .pn-form { display: flex; flex-direction: column; gap: 24px; }
        .pn-field { display: flex; flex-direction: column; gap: 8px; }
        .pn-label { font-size: 13px; font-weight: 700; color: var(--text); margin-left: 4px; }
        .pn-input { background: var(--hover); border: 1.5px solid var(--border); border-radius: 16px; padding: 14px 18px; font-size: 15px; color: var(--text); outline: none; transition: all 0.2s; }
        .pn-input:focus { border-color: var(--brand); background: var(--card); box-shadow: 0 0 0 4px rgba(22, 163, 74, 0.1); }
        .pn-area { min-height: 100px; resize: none; }
        
        .pn-map-trigger { 
          width: 100%; padding: 14px; border-radius: 16px; 
          border: 2px dashed var(--border); background: var(--hover); 
          cursor: pointer; display: flex; align-items: center; 
          justify-content: center; gap: 10px; color: var(--text); 
          font-size: 13px; font-weight: 700; transition: all 0.2s;
        }
        .pn-map-trigger:hover { border-color: var(--brand); background: rgba(22, 163, 74, 0.05); color: var(--brand); }
        
        .pn-map-wrap { display: flex; flex-direction: column; gap: 10px; }
        .pn-map-header { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--muted); font-weight: 700; }
        .pn-map-header button { background: none; border: none; color: var(--muted); cursor: pointer; padding: 4px; }
        .pn-map-loading { height: 280px; background: var(--hover); border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: var(--muted); }

        .pn-loc-chip { 
          display: flex; align-items: center; gap: 8px; margin-top: 8px; 
          background: rgba(22, 163, 74, 0.08); border: 1px solid rgba(22, 163, 74, 0.2); 
          border-radius: 12px; padding: 10px 14px; 
        }
        .pn-loc-text { flex: 1; font-size: 13px; font-weight: 700; color: var(--brand); overflow: hidden; text-overflow: ellipsis; whiteSpace: nowrap; }
        .pn-loc-chip button { background: none; border: none; color: var(--muted); cursor: pointer; font-size: 14px; }

        .pn-error { padding: 14px; background: #fef2f2; color: #b91c1c; border-radius: 14px; font-size: 13px; font-weight: 600; text-align: center; }
        .pn-submit { background: linear-gradient(135deg, var(--brand), #166534); color: white; border: none; border-radius: 18px; padding: 16px; font-size: 16px; font-weight: 800; cursor: pointer; transition: all 0.2s; margin-top: 20px; box-shadow: 0 8px 20px rgba(22, 163, 74, 0.2); }
        .pn-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(22, 163, 74, 0.3); }
        .pn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
        @media (max-width: 480px) {
          .pn-card { padding: 24px; border-radius: 24px; }
          .pn-container { padding-top: 20px; }
        }
      `}</style>
        </div>
    );
}

function MapPinIcon({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    );
}

