"use client";

import { Globe, ShieldCheck, Zap, MessageSquare, Leaf, Users, Star, Repeat2 } from "lucide-react";
import { useLanguage } from "@/providers/language.context";

// ── Review data ──────────────────────────────────────────────────────────────
const REVIEWS = [
  { name: "Priya S.",      location: "Pune",       rating: 5, text: "Swapped my old phone for a laptop bag. The whole process was smooth and the community is so trustworthy!" },
  { name: "Rahul M.",      location: "Mumbai",     rating: 5, text: "Finally a platform that makes reusing items super easy. Listed my books and got a swap request within hours." },
  { name: "Anjali K.",     location: "Nashik",     rating: 5, text: "Love the donation campaigns. Donated clothes for flood victims and the organiser was very professional." },
  { name: "Vikram P.",     location: "Nagpur",     rating: 5, text: "The verified profiles make me feel safe meeting strangers. Completed 5 swaps already with zero issues." },
  { name: "Sneha T.",      location: "Aurangabad", rating: 5, text: "Got a perfectly working mixer for my old textbooks. Zero waste and zero cost — exactly as promised!" },
  { name: "Amit D.",       location: "Solapur",    rating: 5, text: "Real-time notifications when someone wants to swap. The app is fast and the UI is clean and modern." },
  { name: "Kavita R.",     location: "Pune",       rating: 5, text: "I was sceptical at first but the community ratings helped me pick trustworthy swappers. Highly recommend!" },
  { name: "Deepak N.",     location: "Kolhapur",   rating: 5, text: "Listed 10 items in one go. Everything was swapped within a week. This platform is a game changer." },
  { name: "Pooja J.",      location: "Thane",      rating: 5, text: "The in-app chat made arranging the swap meet so easy. No need to share personal phone numbers." },
  { name: "Suresh B.",     location: "Pune",       rating: 5, text: "Donated to 3 campaigns and the organisers were all genuine. Great way to help the community." },
];

export default function TrustStrip() {
  const { t } = useLanguage();

  const TRUST_ITEMS = [
    { icon: <Globe        size={18} strokeWidth={2} style={{ color:"#16a34a" }} />, bg:"#f0fdf4", titleKey:"trust.ecoTitle",  descKey:"trust.ecoDesc"  },
    { icon: <ShieldCheck  size={18} strokeWidth={2} style={{ color:"#0891b2" }} />, bg:"#f0f9ff", titleKey:"trust.safeTitle", descKey:"trust.safeDesc" },
    { icon: <Zap          size={18} strokeWidth={2} style={{ color:"#9333ea" }} />, bg:"#faf5ff", titleKey:"trust.fastTitle", descKey:"trust.fastDesc" },
    { icon: <MessageSquare size={18} strokeWidth={2} style={{ color:"#ea580c" }} />, bg:"#fff7ed", titleKey:"trust.chatTitle", descKey:"trust.chatDesc" },
    { icon: <Leaf         size={18} strokeWidth={2} style={{ color:"#15803d" }} />, bg:"#f0fdf4", titleKey:"trust.ecoTitle",  descKey:"trust.ecoDesc"  },
    { icon: <Users        size={18} strokeWidth={2} style={{ color:"#7c3aed" }} />, bg:"#f5f3ff", titleKey:"trust.safeTitle", descKey:"trust.safeDesc" },
    { icon: <Star         size={18} strokeWidth={2} style={{ color:"#d97706" }} />, bg:"#fffbeb", titleKey:"trust.fastTitle", descKey:"trust.fastDesc" },
    { icon: <Repeat2      size={18} strokeWidth={2} style={{ color:"#0369a1" }} />, bg:"#eff6ff", titleKey:"trust.chatTitle", descKey:"trust.chatDesc" },
  ];

  const ALL_TRUST   = [...TRUST_ITEMS, ...TRUST_ITEMS];
  const ALL_REVIEWS = [...REVIEWS, ...REVIEWS];

  return (
    <div style={{ padding:"20px 0 56px" }}>

      {/* ── Review Strip — moves RIGHT (opposite direction) ── */}
      <div className="ts-wrapper" style={{ marginBottom:"20px" }}>
        <div className="ts-fade-left"  />
        <div className="ts-fade-right" />
        <div className="ts-track ts-track-reverse">
          {ALL_REVIEWS.map((r, i) => (
            <div key={i} className="ts-card ts-review-card">
              <div className="ts-review-top">
                <div className="ts-review-avatar">
                  {r.name.split(" ").map(n => n[0]).join("").slice(0,2)}
                </div>
                <div>
                  <p className="ts-review-name">{r.name}</p>
                  <p className="ts-review-loc">{r.location}</p>
                </div>
                <div className="ts-review-stars">
                  {"★".repeat(r.rating)}
                </div>
              </div>
              <p className="ts-review-text">{r.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Trust Strip — moves LEFT ── */}
      <div className="ts-wrapper">
        <div className="ts-fade-left"  />
        <div className="ts-fade-right" />
        <div className="ts-track">
          {ALL_TRUST.map((item, i) => (
            <div key={i} className="ts-card ts-trust-card">
              <div className="ts-icon" style={{ background: item.bg }}>
                {item.icon}
              </div>
              <div className="ts-text">
                <p className="ts-title">{t(item.titleKey)}</p>
                <p className="ts-desc">{t(item.descKey)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        /* ── Wrapper ── */
        .ts-wrapper {
          position: relative;
          overflow: hidden;
          padding: 28px 0; /* enough room for scale(1.16) without clipping */
          max-width: 100vw;
        }

        /* ── Fade edges ── */
        .ts-fade-left, .ts-fade-right {
          position: absolute; top: 0; bottom: 0;
          width: 100px; z-index: 2; pointer-events: none;
        }
        .ts-fade-left  { left:  0; background: linear-gradient(to right, var(--bg) 0%, transparent 100%); }
        .ts-fade-right { right: 0; background: linear-gradient(to left,  var(--bg) 0%, transparent 100%); }

        /* ── Scrolling track ── */
        .ts-track {
          display: flex;
          gap: 14px;
          width: max-content;
          animation: ts-scroll-left 32s linear infinite;
          will-change: transform;
        }
        /* Reverse direction for review strip */
        .ts-track-reverse {
          animation: ts-scroll-right 36s linear infinite;
        }
        /* Pause entire strip when any card is hovered */
        .ts-wrapper:has(.ts-card:hover) .ts-track {
          animation-play-state: paused;
        }

        @keyframes ts-scroll-left  { 0% { transform: translateX(0); }    100% { transform: translateX(-50%); } }
        @keyframes ts-scroll-right { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); }    }

        /* ── Base card ── */
        .ts-card {
          flex-shrink: 0;
          border-radius: 16px;
          border: 1px solid var(--border);
          background: var(--card);
          box-shadow: 0 1px 4px rgba(0,0,0,.05);
          cursor: default;
          position: relative;
          z-index: 1;
          /* scale only — no width change, no layout shift */
          transition: transform .28s cubic-bezier(.34,1.35,.64,1),
                      box-shadow .25s ease,
                      border-color .22s ease;
        }
        .ts-card:hover {
          transform: scale(1.16);
          z-index: 20;
          box-shadow: 0 14px 44px rgba(0,0,0,.22);
          border-color: #16a34a;
        }

        /* ── TRUST card ── */
        .ts-trust-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          width: 240px;
          padding: 16px 18px;
        }
        .ts-icon {
          width: 40px; height: 40px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          transition: transform .28s cubic-bezier(.34,1.35,.64,1);
        }
        .ts-card:hover .ts-icon { transform: scale(1.1); }
        .ts-text { min-width: 0; overflow: hidden; }
        .ts-title { font-size: 13px; font-weight: 800; color: var(--text); margin: 0 0 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ts-desc  { font-size: 11px; line-height: 1.55; color: var(--muted); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ts-trust-card:hover .ts-title { white-space: normal; }
        .ts-trust-card:hover .ts-desc  { white-space: normal; font-size: 12px; }

        /* ── REVIEW card ── */
        .ts-review-card {
          width: 280px;
          padding: 16px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .ts-review-top {
          display: flex; align-items: center; gap: 10px;
        }
        .ts-review-avatar {
          width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
          background: linear-gradient(135deg,#16a34a,#166534);
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 900; color: white;
        }
        .ts-review-name { font-size: 13px; font-weight: 800; color: var(--text); margin: 0 0 1px; }
        .ts-review-loc  { font-size: 10px; color: var(--muted); margin: 0; font-weight: 500; }
        .ts-review-stars {
          margin-left: auto; flex-shrink: 0;
          font-size: 12px; color: #f59e0b; letter-spacing: 1px;
        }
        .ts-review-text {
          font-size: 12px; line-height: 1.65; color: var(--muted); margin: 0;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          transition: white-space .2s;
        }
        .ts-review-card:hover .ts-review-text {
          white-space: normal;
          font-size: 12.5px;
          color: var(--text);
        }

        /* ── Mobile ── */
        @media (max-width: 640px) {
          .ts-trust-card  { width: 190px; padding: 12px 14px; }
          .ts-review-card { width: 230px; padding: 12px 14px; }
          .ts-card:hover  { transform: scale(1.1); }
          .ts-icon { width: 34px; height: 34px; border-radius: 10px; }
          .ts-track { gap: 10px; }
          .ts-track:not(.ts-track-reverse) { animation-duration: 22s; }
          .ts-track-reverse { animation-duration: 26s; }
          .ts-fade-left, .ts-fade-right { width: 48px; }
        }
      `}} />
    </div>
  );
}
