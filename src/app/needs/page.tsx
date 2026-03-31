"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import { Sparkles, Trash2, Calendar, Target, MapPin } from "lucide-react";
import Link from "next/link";

export default function MyNeedsPage() {
    const [needs, setNeeds] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchNeeds();
    }, []);

    async function fetchNeeds() {
        try {
            const res = await fetch("/api/needs");
            const data = await res.json();
            setNeeds(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Are you sure you want to remove this requirement?")) return;
        try {
            const res = await fetch(`/api/needs/${id}`, { method: "DELETE" });
            if (res.ok) setNeeds(prev => prev.filter(n => n.id !== id));
        } catch (err) {
            console.error(err);
        }
    }

    return (
        <div className="mn-root">
            <Navbar />

            <main className="mn-container">
                <div className="mn-header">
                    <h1 className="mn-title">My Requirements</h1>
                    <p className="mn-subtitle">Manage what you're looking for to get better matches.</p>
                    <Link href="/needs/post" className="mn-add-btn">
                        <Sparkles size={16} /> Post New Need
                    </Link>
                </div>

                {loading ? (
                    <div className="mn-loading">Loading your needs...</div>
                ) : needs.length === 0 ? (
                    <div className="mn-empty">
                        <div className="mn-empty-icon">🍃</div>
                        <h3>No requirements posted yet</h3>
                        <p>Post what you need and our ML engine will find matches from millions of items.</p>
                        <Link href="/needs/post" className="mn-cta">Post a Need Now</Link>
                    </div>
                ) : (
                    <div className="mn-list">
                        {needs.map(need => (
                            <div key={need.id} className="mn-item">
                                <div className="mn-item-main">
                                    <div className="mn-item-info">
                                        <span className="mn-item-cat">{need.category}</span>
                                        <h3 className="mn-item-title">{need.title}</h3>
                                        <div className="mn-item-meta">
                                            <span className="mn-meta-tag"><Calendar size={12} /> {new Date(need.created_at).toLocaleDateString()}</span>
                                            <span className="mn-meta-tag"><Target size={12} /> {need.radius_km}km radius</span>
                                            {need.location_label && <span className="mn-meta-tag"><MapPin size={12} /> {need.location_label}</span>}
                                        </div>
                                    </div>
                                    <div className="mn-item-actions">
                                        <Link href={`/items?needId=${need.id}`} className="mn-item-btn">View Matches</Link>
                                        <button onClick={() => handleDelete(need.id)} className="mn-del-btn" title="Remove">
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            <Footer />

            <style jsx>{`
        .mn-root { background: var(--bg); min-height: 100vh; }
        .mn-container { max-width: 800px; margin: 0 auto; padding: 60px 20px; }
        .mn-header { margin-bottom: 40px; display: flex; flex-direction: column; align-items: center; text-align: center; }
        .mn-title { font-size: 32px; font-weight: 900; color: var(--text); margin: 0; letter-spacing: -0.02em; }
        .mn-subtitle { font-size: 15px; color: var(--muted); margin: 10px 0 24px; }
        .mn-add-btn { background: var(--brand); color: white; border: none; border-radius: 100px; padding: 12px 24px; font-size: 14px; font-weight: 800; text-decoration: none; display: flex; align-items: center; gap: 8px; transition: all 0.2s; box-shadow: 0 4px 12px rgba(22, 163, 74, 0.2); }
        .mn-add-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(22, 163, 74, 0.3); }
        
        .mn-loading { text-align: center; padding: 100px; color: var(--muted); font-weight: 600; }
        .mn-empty { text-align: center; padding: 80px 40px; background: var(--card); border: 1px solid var(--border); border-radius: 32px; }
        .mn-empty-icon { font-size: 48px; margin-bottom: 20px; }
        .mn-empty h3 { font-size: 20px; font-weight: 800; color: var(--text); margin-bottom: 12px; }
        .mn-empty p { font-size: 14px; color: var(--muted); max-width: 300px; margin: 0 auto 24px; line-height: 1.6; }
        .mn-cta { color: var(--brand); font-weight: 800; text-decoration: none; border-bottom: 2px solid var(--brand); }
        
        .mn-list { display: flex; flex-direction: column; gap: 16px; }
        .mn-item { background: var(--card); border: 1.5px solid var(--border); border-radius: 24px; padding: 24px; transition: all 0.2s; }
        .mn-item:hover { border-color: var(--brand); transform: translateX(4px); box-shadow: 0 4px 20px var(--shadow); }
        .mn-item-main { display: flex; justify-content: space-between; align-items: center; gap: 20px; }
        .mn-item-info { flex: 1; }
        .mn-item-cat { font-size: 10px; font-weight: 800; color: var(--brand); text-transform: uppercase; letter-spacing: 0.05em; }
        .mn-item-title { font-size: 18px; font-weight: 800; color: var(--text); margin: 4px 0 12px; }
        .mn-item-meta { display: flex; flex-wrap: wrap; gap: 16px; }
        .mn-meta-tag { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); font-weight: 600; }
        .mn-item-actions { display: flex; align-items: center; gap: 16px; }
        .mn-item-btn { background: var(--hover); color: var(--text); border-radius: 14px; padding: 10px 20px; font-size: 13px; font-weight: 700; text-decoration: none; border: 1px solid var(--border); transition: all 0.2s; }
        .mn-item-btn:hover { background: var(--brand); color: white; border-color: var(--brand); }
        .mn-del-btn { width: 44px; height: 44px; border-radius: 14px; border: 1px solid var(--border); background: none; color: #ef4444; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
        .mn-del-btn:hover { background: #fef2f2; border-color: #fecaca; }
        
        @media (max-width: 600px) {
          .mn-item-main { flex-direction: column; align-items: flex-start; }
          .mn-item-actions { width: 100%; justify-content: space-between; margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px; }
        }
      `}</style>
        </div>
    );
}
