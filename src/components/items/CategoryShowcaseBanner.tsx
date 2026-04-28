"use client";

/**
 * CategoryShowcaseBanner — Premium Cinematic Experience
 * 
 * Features:
 * - Direct DOM manipulation for buttery smooth 3D carousel rotation (avoids React re-render lag).
 * - Corrected positioning: Text is high, Carousel is centered, Items are below text.
 * - Seamless transitions between phases.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";

/* ── Types ─────────────────────────────────────────────────────────── */
interface Item {
  id: string;
  title: string;
  category: string;
  images: string[];
  condition: string;
  urgency: string;
  location_label: string | null;
  views: number;
}

/* ── Constants ─────────────────────────────────────────────────────── */
const CATEGORIES = [
  { id: "Electronics", label: "Electronics", emoji: "💻", tag: "Latest Gadgets", bg1: "#060d1f", bg2: "#0a1628", accent: "#38bdf8", glow: "rgba(56,189,248,0.2)" },
  { id: "Books", label: "Books", emoji: "📚", tag: "Stories & Wisdom", bg1: "#1a0f06", bg2: "#2d1a09", accent: "#f59e0b", glow: "rgba(245,158,11,0.2)" },
  { id: "Clothes", label: "Clothes", emoji: "👕", tag: "Fashion & Style", bg1: "#150820", bg2: "#210d35", accent: "#c084fc", glow: "rgba(192,132,252,0.2)" },
  { id: "Furniture", label: "Furniture", emoji: "🛋️", tag: "Home Comfort", bg1: "#0f0a05", bg2: "#1e1408", accent: "#fb923c", glow: "rgba(251,146,60,0.2)" },
  { id: "Vehicles", label: "Vehicles", emoji: "🚗", tag: "Wheels & Rides", bg1: "#050a10", bg2: "#0a1520", accent: "#34d399", glow: "rgba(52,211,153,0.2)" },
  { id: "Kitchen", label: "Kitchen", emoji: "🍳", tag: "Culinary Tools", bg1: "#140808", bg2: "#261010", accent: "#f87171", glow: "rgba(248,113,113,0.2)" },
  { id: "Tools", label: "Tools", emoji: "🔧", tag: "Build & Fix", bg1: "#0a0c0f", bg2: "#141820", accent: "#94a3b8", glow: "rgba(148,163,184,0.15)" },
  { id: "Sports", label: "Sports", emoji: "⚽", tag: "Fitness & Fun", bg1: "#04100a", bg2: "#081f12", accent: "#4ade80", glow: "rgba(74,222,128,0.2)" },
];

const N = CATEGORIES.length;
const STEP = 360 / N;
const RADIUS = 320;

const ITEM_POS = [
  { x: -300, y: 0, r: 0, d: 0 },
  { x: -100, y: 0, r: 0, d: 0.1 },
  { x: 100, y: 0, r: 0, d: 0.2 },
  { x: 300, y: 0, r: 0, d: 0.3 },
];

/* ── Components ────────────────────────────────────────────────────── */

function ItemCard({ item, accent, pos, visible }: {
  item: Item;
  accent: string;
  pos: { x: number; y: number; r: number; d: number };
  visible: boolean;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const img = item.images?.[0];

  const onMove = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const b = ref.current.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5;
    const y = (e.clientY - b.top) / b.height - 0.5;
    ref.current.style.setProperty("--rx", `${-y * 20}deg`);
    ref.current.style.setProperty("--ry", `${x * 20}deg`);
  };

  const onLeave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty("--rx", "0deg");
    ref.current.style.setProperty("--ry", "0deg");
  };

  return (
    <Link
      ref={ref}
      href={`/items/${item.id}`}
      className={`premium-item-card ${visible ? "card-enter" : "card-exit"}`}
      style={{
        "--ix": `${pos.x}px`,
        "--iy": `${pos.y}px`,
        "--ir": `${pos.r}deg`,
        "--id": `${pos.d}s`,
        "--accent": accent,
      } as React.CSSProperties}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      <div className="card-inner">
        <div className="card-image-wrap">
          {img ? (
            <img src={img} alt={item.title} className="card-image" loading="lazy" />
          ) : (
            <div className="card-placeholder">📦</div>
          )}
          <div className="card-badge">{item.condition}</div>
        </div>
        <div className="card-content">
          <h4 className="card-title">{item.title}</h4>
          <div className="card-footer">
            <span className="card-views">👁 {item.views}</span>
            <div className="card-action-dot" style={{ background: accent }}></div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CategoryShowcaseBanner() {
  const [catIdx, setCatIdx] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [phase, setPhase] = useState<"spin" | "land" | "reveal" | "show" | "hide">("spin");
  const [isPaused, setIsPaused] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const requestRef = useRef<number>(0);
  const phaseRef = useRef<string>("spin");
  const isPausedRef = useRef(false);
  const timeInPhaseRef = useRef(0);
  
  const currentCat = CATEGORIES[catIdx];

  // Sync refs for animation loop
  useEffect(() => { 
    phaseRef.current = phase;
    isPausedRef.current = isPaused;
  }, [phase, isPaused]);

  // ── Fetch Logic ──
  const fetchItems = useCallback(async (category: string) => {
    try {
      const res = await fetch(`/api/items?category=${encodeURIComponent(category)}&limit=4&status=available`);
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch items:", err);
    }
  }, []);

  // ── Butter-Smooth Animation Loop (Direct DOM) ──
  // ── Unified Animation & Timing Loop (supports Pause) ──
  const tick = useCallback(() => {
    if (isPausedRef.current) {
      requestRef.current = requestAnimationFrame(tick);
      return;
    }

    // 1. Continuous Rotation logic
    if (phaseRef.current === "spin" && carouselRef.current) {
      angleRef.current += 0.8;
      carouselRef.current.style.transform = `rotateX(-8deg) rotateY(${-angleRef.current}deg)`;
    }

    // 2. Phase Advancement logic (Timer-less for easy pause)
    timeInPhaseRef.current += 16.67; // approx ms per frame

    const p = phaseRef.current;
    if (p === "spin" && timeInPhaseRef.current > 3000) {
      setPhase("land");
      timeInPhaseRef.current = 0;
      
      const currentRawAngle = angleRef.current % 360;
      const targetAngle = catIdx * STEP;
      let diff = (targetAngle - currentRawAngle + 360) % 360;
      if (diff < 60) diff += 360; 
      angleRef.current += diff;
      if (carouselRef.current) {
        carouselRef.current.style.transform = `rotateX(-8deg) rotateY(${-angleRef.current}deg)`;
      }
      fetchItems(CATEGORIES[catIdx].id);
    } 
    else if (p === "land" && timeInPhaseRef.current > 1200) {
      setPhase("reveal");
      timeInPhaseRef.current = 0;
    }
    else if (p === "reveal" && timeInPhaseRef.current > 1200) {
      setPhase("show");
      timeInPhaseRef.current = 0;
    }
    else if (p === "show" && timeInPhaseRef.current > 4500) {
      setPhase("hide");
      timeInPhaseRef.current = 0;
    }
    else if (p === "hide" && timeInPhaseRef.current > 800) {
      setCatIdx(prev => (prev + 1) % N);
      setPhase("spin");
      timeInPhaseRef.current = 0;
    }

    requestRef.current = requestAnimationFrame(tick);
  }, [catIdx, fetchItems]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(requestRef.current);
  }, [tick]);

  const isSpinning = phase === "spin";

  return (
    <div className="premium-banner-root" style={{
      "--bg1": currentCat.bg1,
      "--bg2": currentCat.bg2,
      "--accent": currentCat.accent,
      "--glow": currentCat.glow
    } as React.CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      
      {/* Background */}
      <div className="bg-gradient"></div>
      <div className="bg-glow-orb"></div>
      <div className="bg-particles"></div>

      {/* Cinematic Text */}
      <div className="text-layer">
        <div className="text-anim-box" key={`${catIdx}-${isSpinning}`}>
          <span className="eyebrow" style={{ color: "var(--accent)" }}>
            {isSpinning ? "Exploring Sustainable Options" : "EcoSwap Spotlight"}
          </span>
          <h1 className="main-headline">
            {isSpinning ? "Eco-Friendly Exchange" : `Discover ${currentCat.label}`}
          </h1>
          <p className="sub-headline">
            {isSpinning ? "Giving items a second life, one swap at a time." : currentCat.tag}
          </p>
        </div>
      </div>

      {/* 3D Carousel (Centered) */}
      <div className={`carousel-container ${phase === "reveal" || phase === "show" ? "carousel-out" : "carousel-in"}`}>
        <div ref={carouselRef} className={`carousel-3d ${phase === "land" ? "smooth-land" : ""}`}>
          {CATEGORIES.map((c, i) => (
            <div
              key={c.id}
              className={`category-card ${i === catIdx && phase !== "spin" ? "card-active" : ""}`}
              style={{
                transform: `rotateY(${i * STEP}deg) translateZ(${RADIUS}px)`
              }}
            >
              <div className="cat-glass">
                <span className="cat-emoji">{c.emoji}</span>
                <span className="cat-name">{c.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Item cards (Moved below text/carousel) */}
      <div 
        className="items-layer"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {Array.from({ length: 4 }).map((_, i) => {
          const item = items[i];
          const pos = ITEM_POS[i];
          if (item) {
            return (
              <ItemCard
                key={`${catIdx}-${item.id}`}
                item={item}
                accent={currentCat.accent}
                pos={pos}
                visible={phase === "reveal" || phase === "show"}
              />
            );
          }
          return (
            <div
              key={`empty-${i}`}
              className={`premium-item-card empty ${phase === "reveal" || phase === "show" ? "card-enter" : "card-exit"}`}
              style={{
                "--ix": `${pos.x}px`, "--iy": `${pos.y}px`, "--ir": `${pos.r}deg`, "--id": `${pos.d}s`
              } as React.CSSProperties}
            >
              <div className="card-inner">
                <div className="card-image-wrap">
                  <div className="card-placeholder" style={{ opacity: 0.1 }}>📦</div>
                </div>
                <div className="card-content">
                  <div className="card-title" style={{ opacity: 0.2 }}>Upcoming...</div>
                  <div className="card-footer" style={{ opacity: 0.2 }}>
                    <span className="card-views">👁 0</span>
                    <div className="card-action-dot" style={{ background: "rgba(255,255,255,0.1)" }}></div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STYLES = `
.premium-banner-root {
  position: relative;
  height: 750px;
  width: 100%;
  overflow: hidden;
  background: var(--bg1);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', sans-serif;
  transition: background 1.5s cubic-bezier(0.4, 0, 0.2, 1);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 30%, var(--bg2) 0%, transparent 70%);
  z-index: 1;
}
.bg-glow-orb {
  position: absolute;
  width: 650px;
  height: 650px;
  background: var(--glow);
  filter: blur(140px);
  border-radius: 50%;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1;
  transition: background 1.5s ease;
}

.text-layer {
  position: absolute;
  top: 100px;
  text-align: center;
  z-index: 10;
  pointer-events: none;
  width: 100%;
}
.text-anim-box {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.text-anim-box > * {
  opacity: 0;
  animation: textSlideUp 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
.text-anim-box .eyebrow { animation-delay: 0s; }
.text-anim-box .main-headline { 
  animation-delay: 0.15s; 
  animation-name: textSlideUp, headlineBreath;
  animation-duration: 0.9s, 4s;
  animation-iteration-count: 1, infinite;
  animation-timing-function: ease, ease-in-out;
}
.text-anim-box .sub-headline { animation-delay: 0.3s; }

@keyframes textSlideUp {
  from { opacity: 0; transform: translateY(30px); filter: blur(12px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
}
@keyframes headlineBreath {
  0%, 100% { letter-spacing: -2.5px; opacity: 1; }
  50% { letter-spacing: -1.5px; opacity: 0.9; }
}
.eyebrow {
  display: block;
  font-size: 14px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 4px;
  color: var(--accent);
  margin-bottom: 12px;
  transition: all 0.5s ease;
}
.main-headline {
  font-size: 64px;
  font-weight: 900;
  color: #fff;
  margin: 0;
  letter-spacing: -2.5px;
  transition: all 0.8s ease;
}
.sub-headline {
  font-size: 22px;
  color: rgba(255,255,255,0.6);
  margin-top: 10px;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
  transition: all 0.8s ease;
}

.carousel-container {
  position: absolute;
  top: 48%; /* Centered in banner */
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 350px;
  perspective: 1400px;
  z-index: 5;
  transition: all 0.8s ease;
}
.carousel-in { opacity: 1; transform: translate(-50%, -50%) scale(1); }
.carousel-out { opacity: 0; transform: translate(-50%, -50%) scale(0.85); pointer-events: none; }

.carousel-3d {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  will-change: transform;
}
.smooth-land {
  transition: transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.category-card {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 150px;
  height: 170px;
  margin-left: -75px;
  margin-top: -85px;
  backface-visibility: hidden;
}
.cat-glass {
  width: 100%;
  height: 100%;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.1);
  backdrop-filter: blur(12px);
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: all 0.5s ease;
}
.card-active .cat-glass {
  background: rgba(255,255,255,0.08);
  border-color: var(--accent);
  box-shadow: 0 0 50px var(--glow);
  transform: scale(1.15);
}
.cat-emoji { font-size: 52px; margin-bottom: 12px; }
.cat-name { font-size: 15px; font-weight: 800; color: #fff; text-transform: uppercase; letter-spacing: 1.5px; }

.items-layer {
  position: absolute;
  top: 58%; /* Moved lower to not hide text */
  left: 50%;
  transform: translate(-50%, -50%);
  width: 850px;
  height: 350px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.premium-item-card {
  position: absolute;
  width: 180px;
  background: rgba(15,23,42,0.95);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  overflow: hidden;
  transform-style: preserve-3d;
  pointer-events: auto;
  box-shadow: 0 20px 40px rgba(0,0,0,0.4);
}
.premium-item-card.empty { height: 240px; background: rgba(255,255,255,0.05); }

.card-enter {
  opacity: 1;
  transform: translate(var(--ix), var(--iy)) rotate(var(--ir)) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)) scale(1);
  transition: transform 0.8s cubic-bezier(0.17, 0.67, 0.83, 0.67) var(--id), opacity 0.5s ease var(--id);
}
.card-exit {
  opacity: 0;
  transform: translate(0, 0) rotate(0deg) scale(0.2);
  transition: all 0.7s cubic-bezier(0.7, -0.4, 0.4, 1.4);
}

.premium-banner-root::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, transparent 20%, rgba(0,0,0,0.4) 100%);
  pointer-events: none;
  z-index: 20;
}

.card-image-wrap { position: relative; height: 130px; overflow: hidden; }
.card-image { width: 100%; height: 100%; object-fit: cover; }
.card-badge { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,0.6); color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 700; backdrop-filter: blur(4px); }
.card-content { padding: 12px; }
.card-title { font-size: 13px; color: #fff; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
.card-views { font-size: 10px; color: rgba(255,255,255,0.5); }
.card-action-dot { width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 10px currentColor; }

@media (max-width: 900px) {
  .premium-banner-root { height: 650px; }
  .main-headline { font-size: 42px; }
  .sub-headline { font-size: 16px; padding: 0 20px; }
  .text-layer { top: 60px; }
  .carousel-container { top: 48%; transform: translate(-50%, -50%) scale(0.8); }
  .items-layer { top: 62%; transform: translate(-50%, -50%) scale(0.75); }
}

@media (max-width: 600px) {
  .premium-banner-root { height: 650px; }
  .main-headline { font-size: 32px; }
  .sub-headline { font-size: 14px; }
  .carousel-container { top: 42%; transform: translate(-50%, -50%) scale(0.65); }
  .items-layer { top: 62%; transform: translate(-50%, -50%) scale(0.85); }
  
  /* 2x2 Grid for Mobile */
  .premium-item-card { width: 140px; }
  .premium-item-card:nth-child(1) { --ix: -75px !important; --iy: -135px !important; }
  .premium-item-card:nth-child(2) { --ix: 75px !important;  --iy: -135px !important; }
  .premium-item-card:nth-child(3) { --ix: -75px !important; --iy: 135px !important; }
  .premium-item-card:nth-child(4) { --ix: 75px !important;  --iy: 135px !important; }
}
`;
