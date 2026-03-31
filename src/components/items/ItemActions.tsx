"use client";

import { useEffect, useState } from "react";

// ── Wishlist Button ────────────────────────────────────────────────────────────
export function WishlistButton({ itemId }: { itemId: string }) {
  const [wishlisted, setWishlisted] = useState(false);
  const [loading,    setLoading]    = useState(true);
  const [animating,  setAnimating]  = useState(false);

  useEffect(() => {
    fetch(`/api/wishlist?item_id=${itemId}`)
      .then(r => r.json())
      .then(d => { setWishlisted(d.wishlisted); setLoading(false); });
  }, [itemId]);

  const toggle = async () => {
    if (loading) return;
    setAnimating(true);
    setWishlisted(prev => !prev); // optimistic

    const res  = await fetch("/api/wishlist", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ item_id: itemId }),
    });

    if (!res.ok) {
      setWishlisted(prev => !prev); // revert on error
    } else {
      const data = await res.json();
      setWishlisted(data.wishlisted);
    }

    setTimeout(() => setAnimating(false), 400);
  };

  return (
    <>
      <style>{`
        @keyframes heartPop {
          0%   { transform: scale(1); }
          40%  { transform: scale(1.35); }
          70%  { transform: scale(.88); }
          100% { transform: scale(1); }
        }
        .wl-btn {
          padding: 5px 11px;
          border-radius: 100px;
          border: 1.5px solid var(--border);
          background: transparent;
          color: var(--muted);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          white-space: nowrap;
          transition: border-color .15s, color .15s, background .15s;
        }
        .wl-btn.saved {
          border-color: #f43f5e;
          color: #f43f5e;
          background: #fff1f2;
        }
        .wl-btn:hover:not(.saved) { border-color: #f43f5e; color: #f43f5e; }
        .wl-btn:hover.saved       { background: #ffe4e6; }
        .wl-heart { display:inline-block; }
        .wl-heart.pop { animation: heartPop .35s ease; }
      `}</style>

      <button
        className={`wl-btn${wishlisted ? " saved" : ""}`}
        onClick={toggle}
        disabled={loading}
        title={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      >
        <span className={`wl-heart${animating ? " pop" : ""}`}>
          {wishlisted
            ? <svg width="13" height="13" viewBox="0 0 24 24" fill="#f43f5e" stroke="#f43f5e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
          }
        </span>
        {wishlisted ? "Saved" : "Wishlist"}
      </button>
    </>
  );
}

// ── Interested Button ──────────────────────────────────────────────────────────
export function InterestedButton({ itemId, initialCount }: { itemId: string; initialCount: number }) {
  const [interested, setInterested] = useState(false);
  const [count,      setCount]      = useState(initialCount);
  const [loading,    setLoading]    = useState(true);
  const [animating,  setAnimating]  = useState(false);

  // Check initial state via wishlist endpoint (same mechanism)
  useEffect(() => {
    fetch(`/api/wishlist?item_id=${itemId}`)
      .then(r => r.json())
      .then(d => { setInterested(d.wishlisted); setLoading(false); });
  }, [itemId]);

  const toggle = async () => {
    if (loading) return;
    setAnimating(true);

    // Optimistic update
    const wasInterested = interested;
    setInterested(!wasInterested);
    setCount(c => wasInterested ? Math.max(0, c - 1) : c + 1);

    const res = await fetch("/api/items/interested", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ item_id: itemId }),
    });

    if (!res.ok) {
      // Revert
      setInterested(wasInterested);
      setCount(c => wasInterested ? c + 1 : Math.max(0, c - 1));
    } else {
      const data = await res.json();
      setInterested(data.interested);
      setCount(data.count);
    }

    setTimeout(() => setAnimating(false), 400);
  };

  return (
    <>
      <style>{`
        @keyframes firePop {
          0%   { transform: scale(1) rotate(0deg); }
          30%  { transform: scale(1.4) rotate(-8deg); }
          60%  { transform: scale(.9) rotate(4deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        .int-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          background: ${/* will be set inline */ "var(--hover)"};
          border-radius: 10px;
          padding: 7px 12px;
          border: 1px solid var(--border);
          cursor: pointer;
          font-size: 12px;
          font-weight: 700;
          color: var(--text);
          transition: background .15s, border-color .15s;
          user-select: none;
        }
        .int-chip.active {
          background: #fff7ed;
          border-color: #fed7aa;
        }
        .int-chip:hover { border-color: #f97316; }
        .int-fire { display:inline-block; }
        .int-fire.pop { animation: firePop .38s ease; }
        .int-count { font-weight:900; color:#ea580c; }
        .int-label { color:var(--muted); font-weight:600; }
      `}</style>

      <button
        className={`int-chip${interested ? " active" : ""}`}
        onClick={toggle}
        disabled={loading}
        title={interested ? "Remove interest" : "Mark as interested"}
      >
        <span className={`int-fire${animating ? " pop" : ""}`}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
        </span>
        <span className="int-count">{count}</span>
        <span className="int-label">interested</span>
      </button>
    </>
  );
}