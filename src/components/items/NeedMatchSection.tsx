"use client";

import { useEffect, useState } from "react";
import ItemCard from "@/components/items/ItemCard";
import ItemCardSkeleton from "@/components/items/ItemCardSkeleton";
import { Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useUserContext } from "@/providers/user.context";

export default function NeedMatchSection() {
  const [needs, setNeeds] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const userCoords = useUserLocation();
  const { user, authState } = useUserContext();

  useEffect(() => {
    async function fetchNeedsAndMatches() {
      if (authState === "checking") return;
      if (authState === "out" || !user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // 1. Fetch user's needs
        const needsRes = await fetch("/api/needs");

        // If unauthorized (not logged in), skip without error
        if (needsRes.status === 401) {
          setLoading(false);
          return;
        }

        if (!needsRes.ok) throw new Error("Failed to fetch needs");
        const needsData = await needsRes.json();

        if (needsData.length === 0) {
          setLoading(false);
          return;
        }

        setNeeds(needsData);
        const topNeed = needsData[0];

        // 2. Fetch matches for the top need
        const lat = userCoords?.lat || topNeed.latitude || "";
        const lng = userCoords?.lng || topNeed.longitude || "";

        const matchRes = await fetch(`/api/needs/match?needId=${topNeed.id}&lat=${lat}&lng=${lng}`);
        if (!matchRes.ok) throw new Error("Failed to fetch matches");
        const matchData = await matchRes.json();

        setMatches(matchData.items || []);
      } catch (err: any) {
        console.error("Match Engine Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchNeedsAndMatches();
  }, [userCoords, user, authState]);

  if (!loading && (needs.length === 0 || matches.length === 0)) {
    return null; // Don't show anything if no needs or no matches
  }

  return (
    <section className="nm-section">
      <div className="nm-header">
        <div className="nm-title-group">
          <div className="nm-icon-wrap">
            <Sparkles size={20} className="nm-icon" />
          </div>
          <div>
            <h2 className="nm-title">🎯 Best Matches for Your Needs</h2>
            <p className="nm-subtitle">
              Based on your requirement: <span className="nm-need-highlight">"{needs[0]?.title}"</span>
            </p>
          </div>
        </div>
        <Link href="/needs" className="nm-view-all">
          Manage Needs <ArrowRight size={14} />
        </Link>
      </div>

      <div className="nm-grid">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <ItemCardSkeleton key={i} />)
        ) : (
          matches.map((item) => (
            <div key={item.id} className="nm-card-wrapper">
              <ItemCard item={item} />
              <div className={`nm-match-badge ${item.is_global_match ? 'nm-global' : 'nm-local'}`}>
                <div className="nm-match-bar" style={{ width: `${item._matchPct}%` }} />
                <span className="nm-match-text">
                  {item._matchPct}% Match
                  <span className="nm-tier-label">
                    • {item.is_global_match ? 'Global' : 'Local'}
                  </span>
                </span>
              </div>
              {item.is_global_match && (
                <div className="nm-global-hint" title="We expanded your search globally to find the best possible semantic match!">
                  Global Match
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .nm-section {
          margin: 32px 0;
          padding: 24px;
          background: linear-gradient(135deg, var(--card) 0%, rgba(22, 163, 74, 0.05) 100%);
          border: 1px solid var(--border);
          border-radius: 24px;
          box-shadow: 0 4px 20px var(--shadow);
        }
        .nm-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }
        .nm-title-group {
          display: flex;
          gap: 16px;
          align-items: center;
        }
        .nm-icon-wrap {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          background: var(--brand);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(22, 163, 74, 0.3);
        }
        .nm-title {
          font-size: 18px;
          font-weight: 800;
          color: var(--text);
          margin: 0;
          letter-spacing: -0.01em;
        }
        .nm-subtitle {
          font-size: 13px;
          color: var(--muted);
          margin: 4px 0 0;
        }
        .nm-need-highlight {
          color: var(--brand);
          font-weight: 700;
        }
        .nm-view-all {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          color: var(--brand);
          text-decoration: none;
          padding: 8px 16px;
          border-radius: 100px;
          background: rgba(22, 163, 74, 0.08);
          transition: all 0.2s;
        }
        .nm-view-all:hover {
          background: var(--brand);
          color: white;
        }
        .nm-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 20px;
        }
        .nm-card-wrapper {
          position: relative;
        }
        .nm-match-badge {
          position: absolute;
          bottom: 12px;
          left: 12px;
          right: 12px;
          height: 24px;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(8px);
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          align-items: center;
          padding: 0 10px;
          z-index: 20;
        }
        .nm-global {
          background: rgba(107, 114, 128, 0.85); /* Muted gray for global */
        }
        .nm-local {
          background: rgba(22, 163, 74, 0.85); /* Brand green for local */
        }
        .nm-match-bar {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          background: var(--brand);
          opacity: 0.4;
          transition: width 1s ease-out;
        }
        .nm-global .nm-match-bar {
          background: #6366f1; /* Indigo for global bar */
        }
        .nm-match-text {
          position: relative;
          color: white;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          display: flex;
          align-items: center;
        }
        .nm-tier-label {
          margin-left: 4px;
          opacity: 0.8;
          font-size: 9px;
        }
        .nm-global-hint {
          position: absolute;
          top: 8px;
          right: 8px;
          background: #6366f1;
          color: white;
          font-size: 9px;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 100px;
          box-shadow: 0 2px 8px rgba(99, 102, 241, 0.4);
          z-index: 25;
        }
        @media (max-width: 640px) {
          .nm-section { padding: 16px; margin: 20px 0; border-radius: 20px; }
          .nm-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
          .nm-header { flex-direction: column; gap: 16px; }
          .nm-view-all { width: 100%; justify-content: center; }
        }
      `}</style>
    </section>
  );
}
