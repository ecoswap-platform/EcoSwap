"use client";
/**
 * HowItWorksBanner — Animated 3-step explainer
 *
 * Step 1 → List:  Phone screen rises, item card floats up with a spring pop
 * Step 2 → Match: Two item cards orbit each other and swap with a spark burst
 * Step 3 → Done:  Both users appear with ✅ and star rating fills up
 *
 * Each step: 2s display + 0.8s transition = 8.4s full loop
 * Pure CSS + React state — no canvas, no video, no external lib
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const STEP_DURATION  = 2200;  // ms each step is shown
const TRANS_DURATION = 700;   // ms cross-fade between steps
const TOTAL_STEPS    = 3;

const STEPS = [
  {
    step: 1,
    label: "List Your Item",
    tag: "STEP 1",
    headline: "Got something you don't use?",
    sub: "Take a photo, set a category, and list it in under 2 minutes. It's free forever.",
    cta: { label: "List an Item →", href: "/items/add" },
    accent: "#22c55e",
    bg: "linear-gradient(135deg, #052e1a 0%, #0d3321 40%, #14532d 80%, #166534 100%)",
  },
  {
    step: 2,
    label: "Find a Match",
    tag: "STEP 2",
    headline: "Connect with local swappers.",
    sub: "Browse nearby listings, message the owner, and agree on a swap. No cash involved.",
    cta: { label: "Browse Items →", href: "/items" },
    accent: "#818cf8",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #2d2a6e 40%, #3730a3 80%, #4338ca 100%)",
  },
  {
    step: 3,
    label: "Complete the Swap",
    tag: "STEP 3",
    headline: "Meet, exchange, rate.",
    sub: "Hand over your item, receive theirs, then rate the experience. Zero waste, zero cost.",
    cta: { label: "Join EcoSwap →", href: "/signup" },
    accent: "#fbbf24",
    bg: "linear-gradient(135deg, #1c1917 0%, #3d2d14 40%, #78350f 80%, #92400e 100%)",
  },
];

// ── Mini SVG icons used in the animation ─────────────────────────────────────
function PhoneSVG({ color }: { color: string }) {
  return (
    <svg width="54" height="90" viewBox="0 0 54 90" fill="none">
      <rect x="2" y="2" width="50" height="86" rx="10" fill="#0f172a" stroke={color} strokeWidth="2.5"/>
      <rect x="8" y="14" width="38" height="58" rx="4" fill="#1e293b"/>
      <rect x="20" y="82" width="14" height="3" rx="1.5" fill={color} opacity=".6"/>
      <circle cx="27" cy="8" r="2" fill={color} opacity=".5"/>
    </svg>
  );
}

function ItemCardMini({ emoji, label, color, style }: { emoji: string; label: string; color: string; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: "#1e293b",
      border: `1.5px solid ${color}55`,
      borderRadius: "12px",
      padding: "8px 12px",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      boxShadow: `0 4px 16px rgba(0,0,0,.4), 0 0 0 1px ${color}22`,
      ...style,
    }}>
      <span style={{ fontSize: "20px", lineHeight: 1 }}>{emoji}</span>
      <span style={{ fontSize: "11px", fontWeight: 800, color: "#e2e8f0", whiteSpace: "nowrap" }}>{label}</span>
    </div>
  );
}

function UserAvatarMini({ initials, color, checkmark, rating, style }: {
  initials: string; color: string; checkmark?: boolean; rating?: number; style?: React.CSSProperties;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", ...style }}>
      <div style={{ position: "relative" }}>
        <div style={{
          width: "52px", height: "52px", borderRadius: "50%",
          background: `linear-gradient(135deg, ${color}cc, ${color}66)`,
          border: `2.5px solid ${color}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "16px", fontWeight: 900, color: "white",
          boxShadow: `0 4px 16px ${color}44`,
        }}>{initials}</div>
        {checkmark && (
          <div style={{
            position: "absolute", bottom: -4, right: -4,
            width: "20px", height: "20px", borderRadius: "50%",
            background: "#22c55e", border: "2px solid #0f172a",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "10px",
          }}>✓</div>
        )}
      </div>
      {rating !== undefined && (
        <div style={{ display: "flex", gap: "2px" }}>
          {[1,2,3,4,5].map(i => (
            <span key={i} style={{ fontSize: "10px", color: i <= rating ? "#fbbf24" : "#334155" }}>★</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Step 1: Phone + floating item card ────────────────────────────────────────
function Step1Scene({ active, color }: { active: boolean; color: string }) {
  return (
    <div style={{ position: "relative", width: "220px", height: "180px", margin: "0 auto" }}>

      {/* Phone */}
      <div style={{
        position: "absolute", bottom: 10, left: "50%",
        transform: `translateX(-50%) translateY(${active ? "0" : "30px"})`,
        opacity: active ? 1 : 0,
        transition: "transform .7s cubic-bezier(.34,1.56,.64,1), opacity .5s ease",
      }}>
        <PhoneSVG color={color}/>
      </div>

      {/* Floating item cards — staggered pop */}
      {[
        { emoji:"💻", label:"Laptop",  left:"0px",  bottom:"90px",  delay:.1 },
        { emoji:"📚", label:"Books",   left:"130px", bottom:"70px",  delay:.25 },
        { emoji:"👕", label:"Clothes", left:"60px",  bottom:"140px", delay:.4 },
      ].map((c, i) => (
        <div key={i} style={{
          position: "absolute",
          left: c.left, bottom: c.bottom,
          transform: active ? "scale(1) translateY(0)" : "scale(0.5) translateY(20px)",
          opacity: active ? 1 : 0,
          transition: `transform .55s cubic-bezier(.34,1.56,.64,1) ${c.delay}s, opacity .4s ease ${c.delay}s`,
        }}>
          <ItemCardMini emoji={c.emoji} label={c.label} color={color}/>
        </div>
      ))}

      {/* Upload arrow */}
      <div style={{
        position: "absolute", bottom: "96px", left: "50%", transform: "translateX(-50%)",
        opacity: active ? 1 : 0,
        transition: "opacity .4s ease .5s",
        animation: active ? "hiw-bounce-up 1.2s ease-in-out .5s infinite" : "none",
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="18 15 12 9 6 15"/>
        </svg>
      </div>
    </div>
  );
}

// ── Step 2: Two items orbit and swap ─────────────────────────────────────────
function Step2Scene({ active, color }: { active: boolean; color: string }) {
  const [swapped, setSwapped] = useState(false);

  useEffect(() => {
    if (!active) { setSwapped(false); return; }
    const t = setTimeout(() => setSwapped(true), 900);
    return () => clearTimeout(t);
  }, [active]);

  return (
    <div style={{ position: "relative", width: "220px", height: "180px", margin: "0 auto" }}>

      {/* Connection line */}
      <div style={{
        position: "absolute",
        top: "50%", left: "20px", right: "20px",
        height: "1px",
        background: `linear-gradient(90deg, transparent, ${color}88, transparent)`,
        opacity: active ? 1 : 0,
        transition: "opacity .4s ease .3s",
      }}/>

      {/* Spark dots along the line */}
      {active && [0.2, 0.4, 0.6, 0.8].map((p, i) => (
        <div key={i} style={{
          position: "absolute",
          top: "calc(50% - 3px)",
          left: `calc(20px + ${p * 80}%)`,
          width: "6px", height: "6px",
          borderRadius: "50%",
          background: color,
          boxShadow: `0 0 8px ${color}`,
          animation: `hiw-spark .8s ease-in-out ${i * 0.15}s infinite`,
        }}/>
      ))}

      {/* Left item */}
      <div style={{
        position: "absolute",
        top: "50%", left: "10px",
        transform: `translateY(-50%) translateX(${active ? (swapped ? "120px" : "0px") : "-20px"})`,
        opacity: active ? 1 : 0,
        transition: "transform .7s cubic-bezier(.68,-0.55,.27,1.55), opacity .4s",
      }}>
        <ItemCardMini emoji="💻" label="Laptop" color={color}/>
      </div>

      {/* Right item */}
      <div style={{
        position: "absolute",
        top: "50%", right: "10px",
        transform: `translateY(-50%) translateX(${active ? (swapped ? "-120px" : "0px") : "20px"})`,
        opacity: active ? 1 : 0,
        transition: "transform .7s cubic-bezier(.68,-0.55,.27,1.55) .05s, opacity .4s .05s",
      }}>
        <ItemCardMini emoji="🎸" label="Guitar" color={color}/>
      </div>

      {/* Swap icon center */}
      <div style={{
        position: "absolute",
        top: "50%", left: "50%",
        transform: `translate(-50%,-50%) scale(${active && !swapped ? 1 : 0}) rotate(${swapped ? 180 : 0}deg)`,
        opacity: active && !swapped ? 1 : 0,
        transition: "transform .4s cubic-bezier(.34,1.56,.64,1), opacity .3s",
      }}>
        <div style={{
          width: "36px", height: "36px", borderRadius: "50%",
          background: `linear-gradient(135deg, ${color}, ${color}88)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 0 20px ${color}66`,
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/>
            <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
          </svg>
        </div>
      </div>

      {/* ✅ after swap */}
      <div style={{
        position: "absolute",
        top: "50%", left: "50%",
        transform: `translate(-50%,-50%) scale(${swapped ? 1 : 0})`,
        opacity: swapped ? 1 : 0,
        transition: "transform .4s cubic-bezier(.34,1.56,.64,1) .7s, opacity .3s .7s",
        fontSize: "32px",
      }}>✅</div>

      {/* Message bubbles above */}
      {["Hi! Want to swap?", "Sure! Let's meet 📍"].map((msg, i) => (
        <div key={i} style={{
          position: "absolute",
          top: `${i === 0 ? 14 : 38}px`,
          left: i === 0 ? "8px" : "auto",
          right: i === 1 ? "8px" : "auto",
          background: i === 0 ? color + "cc" : "#1e293b",
          border: `1px solid ${i === 0 ? "transparent" : color + "44"}`,
          color: "white",
          borderRadius: i === 0 ? "12px 12px 12px 2px" : "12px 12px 2px 12px",
          padding: "5px 10px",
          fontSize: "9px", fontWeight: 700,
          whiteSpace: "nowrap",
          boxShadow: "0 2px 8px rgba(0,0,0,.3)",
          transform: `scale(${active ? 1 : 0.7}) translateY(${active ? 0 : 10}px)`,
          opacity: active ? 1 : 0,
          transition: `transform .5s cubic-bezier(.34,1.56,.64,1) ${0.2 + i * 0.15}s, opacity .4s ${0.2 + i * 0.15}s`,
        }}>{msg}</div>
      ))}
    </div>
  );
}

// ── Step 3: Two users with ✅ and star rating ─────────────────────────────────
function Step3Scene({ active, color }: { active: boolean; color: string }) {
  const [stars, setStars] = useState(0);

  useEffect(() => {
    if (!active) { setStars(0); return; }
    let i = 0;
    const fill = () => {
      if (i >= 5) return;
      i++;
      setStars(i);
      setTimeout(fill, 120);
    };
    const t = setTimeout(fill, 600);
    return () => clearTimeout(t);
  }, [active]);

  return (
    <div style={{ position: "relative", width: "220px", height: "180px", margin: "0 auto" }}>

      {/* Confetti dots */}
      {active && ["#22c55e","#fbbf24","#818cf8","#f472b6","#38bdf8"].map((c, i) => (
        <div key={i} style={{
          position: "absolute",
          top: `${10 + Math.sin(i * 72 * Math.PI / 180) * 60 + 60}px`,
          left: `${110 + Math.cos(i * 72 * Math.PI / 180) * 80}px`,
          width: "8px", height: "8px",
          borderRadius: i % 2 === 0 ? "50%" : "2px",
          background: c,
          animation: `hiw-confetti ${0.8 + i * 0.1}s ease-out ${i * 0.08}s infinite`,
        }}/>
      ))}

      {/* User A */}
      <div style={{
        position: "absolute",
        left: "14px", top: "50%",
        transform: `translateY(-50%) translateX(${active ? "0" : "-30px"})`,
        opacity: active ? 1 : 0,
        transition: "transform .6s cubic-bezier(.34,1.56,.64,1), opacity .4s",
      }}>
        <UserAvatarMini initials="RY" color={color} checkmark={active} rating={stars > 2 ? 5 : 0}/>
        <div style={{
          marginTop: "6px", textAlign: "center",
          fontSize: "9px", fontWeight: 700, color: "rgba(255,255,255,.6)",
        }}>Rutik · Pune</div>
      </div>

      {/* Item swap arrows */}
      <div style={{
        position: "absolute",
        top: "42%", left: "50%",
        transform: `translate(-50%,-50%) scale(${active ? 1 : 0.5})`,
        opacity: active ? 1 : 0,
        transition: "transform .5s cubic-bezier(.34,1.56,.64,1) .3s, opacity .4s .3s",
        display: "flex", flexDirection: "column", gap: "6px", alignItems: "center",
      }}>
        {/* Item A going right */}
        <div style={{ display:"flex", alignItems:"center", gap:"4px" }}>
          <span style={{ fontSize:"14px" }}>💻</span>
          <svg width="24" height="10" viewBox="0 0 24 10" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
            <path d="M0 5h20M16 1l4 4-4 4"/>
          </svg>
        </div>
        {/* Item B going left */}
        <div style={{ display:"flex", alignItems:"center", gap:"4px" }}>
          <svg width="24" height="10" viewBox="0 0 24 10" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
            <path d="M24 5H4M8 1l-4 4 4 4"/>
          </svg>
          <span style={{ fontSize:"14px" }}>🎸</span>
        </div>
      </div>

      {/* User B */}
      <div style={{
        position: "absolute",
        right: "14px", top: "50%",
        transform: `translateY(-50%) translateX(${active ? "0" : "30px"})`,
        opacity: active ? 1 : 0,
        transition: "transform .6s cubic-bezier(.34,1.56,.64,1) .1s, opacity .4s .1s",
      }}>
        <UserAvatarMini initials="SK" color={color} checkmark={active} rating={stars > 4 ? 5 : 0}/>
        <div style={{
          marginTop: "6px", textAlign: "center",
          fontSize: "9px", fontWeight: 700, color: "rgba(255,255,255,.6)",
        }}>Suresh · Haveli</div>
      </div>

      {/* "Swap Complete!" ribbon */}
      <div style={{
        position: "absolute",
        bottom: "8px", left: "50%",
        transform: `translateX(-50%) scale(${stars >= 5 ? 1 : 0.7}) translateY(${stars >= 5 ? 0 : 8}px)`,
        opacity: stars >= 5 ? 1 : 0,
        transition: "transform .4s cubic-bezier(.34,1.56,.64,1), opacity .3s",
        background: `linear-gradient(135deg, ${color}ee, ${color}aa)`,
        color: "white",
        borderRadius: "100px",
        padding: "4px 14px",
        fontSize: "10px", fontWeight: 900,
        boxShadow: `0 4px 16px ${color}55`,
        whiteSpace: "nowrap",
      }}>🎉 Swap Complete!</div>
    </div>
  );
}

// ── Main Banner ────────────────────────────────────────────────────────────────
export default function HowItWorksBanner() {
  const [step,       setStep]       = useState(0);  // 0-indexed
  const [animating,  setAnimating]  = useState(false);
  const [sceneReady, setSceneReady] = useState(true);

  // Auto-advance
  useEffect(() => {
    const tm = setInterval(() => {
      setSceneReady(false);
      setAnimating(true);
      setTimeout(() => {
        setStep(s => (s + 1) % TOTAL_STEPS);
        setSceneReady(true);
        setAnimating(false);
      }, TRANS_DURATION);
    }, STEP_DURATION + TRANS_DURATION);
    return () => clearInterval(tm);
  }, []);

  const s = STEPS[step];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .hiw-root {
          position: relative;
          min-height: 320px;
          overflow: hidden;
          transition: background .9s ease;
        }
        .hiw-bg {
          position: absolute; inset: 0;
          transition: opacity .9s ease;
        }
        .hiw-deco-ring {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          border: 1px solid rgba(255,255,255,.06);
        }
        .hiw-content {
          position: relative; z-index: 2;
          max-width: 1400px;
          margin: 0 auto;
          padding: 44px 28px 52px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          align-items: center;
        }
        .hiw-left {}
        .hiw-step-chips {
          display: flex;
          gap: 8px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .hiw-chip {
          padding: 5px 14px;
          border-radius: 100px;
          font-size: 11px;
          font-weight: 800;
          border: 1.5px solid;
          cursor: pointer;
          transition: all .2s;
          letter-spacing: .4px;
        }
        .hiw-chip.active {
          color: white;
        }
        .hiw-chip.inactive {
          opacity: .45;
          background: transparent !important;
          color: rgba(255,255,255,.6);
        }
        .hiw-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255,255,255,.12);
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 100px;
          padding: 5px 14px;
          font-size: 11px;
          font-weight: 800;
          color: rgba(255,255,255,.9);
          margin-bottom: 14px;
          letter-spacing: .6px;
        }
        .hiw-headline {
          font-size: clamp(22px, 3.5vw, 40px);
          font-weight: 900;
          color: white;
          line-height: 1.15;
          margin: 0 0 14px;
          letter-spacing: -.5px;
          transition: opacity .35s, transform .35s;
        }
        .hiw-sub {
          font-size: 14px;
          color: rgba(255,255,255,.75);
          line-height: 1.7;
          margin: 0 0 28px;
          max-width: 420px;
        }
        .hiw-cta {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 12px 22px;
          border-radius: 14px;
          background: white;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
          box-shadow: 0 4px 20px rgba(0,0,0,.2);
          transition: transform .15s, box-shadow .15s;
        }
        .hiw-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(0,0,0,.28);
        }
        .hiw-progress-track {
          margin-top: 24px;
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .hiw-progress-bar {
          flex: 1;
          height: 3px;
          background: rgba(255,255,255,.15);
          border-radius: 2px;
          overflow: hidden;
          cursor: pointer;
        }
        .hiw-progress-fill {
          height: 100%;
          border-radius: 2px;
          transition: width .1s linear;
        }
        .hiw-right {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .hiw-scene-wrap {
          transition: opacity .35s ease, transform .35s ease;
        }
        .hiw-scene-wrap.out {
          opacity: 0;
          transform: scale(.94) translateY(8px);
        }
        .hiw-scene-wrap.in {
          opacity: 1;
          transform: scale(1) translateY(0);
        }

        @keyframes hiw-bounce-up {
          0%,100% { transform: translateY(0); }
          50%      { transform: translateY(-7px); }
        }
        @keyframes hiw-spark {
          0%   { opacity:1; transform:scale(1); }
          100% { opacity:0; transform:scale(0) translateY(-12px); }
        }
        @keyframes hiw-confetti {
          0%   { opacity:1; transform:scale(1) translateY(0); }
          100% { opacity:0; transform:scale(.5) translateY(-20px); }
        }

        @media (max-width: 680px) {
          .hiw-content {
            grid-template-columns: 1fr;
            padding: 32px 20px 48px;
          }
          .hiw-right { order: -1; }
        }
      `}} />

      <div className="hiw-root" style={{ background: s.bg }}>
        {/* Decorative rings */}
        <div className="hiw-deco-ring" style={{ width:400, height:400, top:-100, right:-100 }} />
        <div className="hiw-deco-ring" style={{ width:220, height:220, bottom:-60, left:"15%" }} />
        <div className="hiw-deco-ring" style={{ width:120, height:120, top:30, left:"45%" }} />

        <div className="hiw-content">
          {/* ── Left: text ── */}
          <div className="hiw-left">
            {/* Step chips */}
            <div className="hiw-step-chips">
              {STEPS.map((st, i) => (
                <button
                  key={i}
                  className={`hiw-chip ${i === step ? "active" : "inactive"}`}
                  style={{
                    background: i === step ? s.accent + "33" : "transparent",
                    borderColor: i === step ? s.accent : "rgba(255,255,255,.2)",
                    color:       i === step ? s.accent : "rgba(255,255,255,.5)",
                  }}
                  onClick={() => {
                    if (animating) return;
                    setSceneReady(false);
                    setTimeout(() => { setStep(i); setSceneReady(true); }, 200);
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Tag */}
            <div className="hiw-tag">{s.tag} · HOW IT WORKS</div>

            {/* Headline */}
            <h2
              className="hiw-headline"
              style={{ opacity: sceneReady ? 1 : 0, transform: sceneReady ? "translateY(0)" : "translateY(8px)" }}
            >
              {s.headline}
            </h2>

            {/* Subtext */}
            <p className="hiw-sub">{s.sub}</p>

            {/* CTA */}
            <Link href={s.cta.href} className="hiw-cta" style={{ color: s.accent }}>
              {s.cta.label}
            </Link>

            {/* Step progress bars */}
            <div className="hiw-progress-track">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className="hiw-progress-bar"
                  onClick={() => {
                    if (animating) return;
                    setSceneReady(false);
                    setTimeout(() => { setStep(i); setSceneReady(true); }, 200);
                  }}
                >
                  <div
                    className="hiw-progress-fill"
                    style={{
                      width: i < step ? "100%" : i === step ? "100%" : "0%",
                      background: i <= step ? s.accent : "transparent",
                      transition: i === step ? `width ${STEP_DURATION}ms linear` : "width .2s",
                    }}
                  />
                </div>
              ))}
              <span style={{ fontSize:"11px", color:"rgba(255,255,255,.5)", fontWeight:700, whiteSpace:"nowrap" }}>
                {step + 1} / {TOTAL_STEPS}
              </span>
            </div>
          </div>

          {/* ── Right: animated scene ── */}
          <div className="hiw-right">
            <div className={`hiw-scene-wrap ${sceneReady ? "in" : "out"}`}>
              {step === 0 && <Step1Scene active={sceneReady} color={s.accent}/>}
              {step === 1 && <Step2Scene active={sceneReady} color={s.accent}/>}
              {step === 2 && <Step3Scene active={sceneReady} color={s.accent}/>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
