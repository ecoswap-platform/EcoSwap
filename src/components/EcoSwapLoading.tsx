"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import Navbar from "@/components/navbar/Navbar";

export default function EcoSwapLoading() {
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const numEl = countRef.current;
    const barEl = barRef.current;
    if (!numEl) return;
    const start    = performance.now();
    const duration = 2800;
    const raf = (now: number) => {
      const p     = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val   = Math.floor(eased * 98);
      numEl.textContent = String(val);
      if (barEl) barEl.style.width = `${val}%`;
      if (p < 1) requestAnimationFrame(raf);
      else setTimeout(() => {
        numEl.textContent = "100";
        if (barEl) barEl.style.width = "100%";
      }, 400);
    };
    requestAnimationFrame(raf);
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      {/* Navbar always visible so only content area looks like it's loading */}
      <Navbar />

      {/* Content loading area */}
      <div className="esl-root">
        {/* ── Two-ring spinner with circular logo in centre ── */}
        <div className="esl-spinner-wrap">
          {/* Outer ring */}
          <svg className="esl-ring esl-ring-outer" viewBox="0 0 110 110">
            <circle cx="55" cy="55" r="52" fill="none"
              stroke="#16a34a" strokeWidth="3.5"
              strokeLinecap="round" strokeDasharray="82 246"/>
          </svg>
          {/* Inner ring (counter-clockwise) */}
          <svg className="esl-ring esl-ring-inner" viewBox="0 0 110 110" style={{opacity:.38}}>
            <circle cx="55" cy="55" r="40" fill="none"
              stroke="#22c55e" strokeWidth="2.5"
              strokeLinecap="round" strokeDasharray="60 200"/>
          </svg>
          {/* Circular logo image in centre */}
          <div className="esl-logo-img">
            <Image src="/ecoswap-logo.png" alt="EcoSwap" width={62} height={62}
              style={{ objectFit: "contain", borderRadius: "50%", background: "rgba(22,163,74,.08)" }}
              priority/>
          </div>
        </div>

        {/* ── Dot row ── */}
        <div className="esl-dots">
          {[0,1,2].map(i => <div key={i} className="esl-dot" style={{animationDelay:`${i*0.2}s`}}/>)}
        </div>

        {/* ── Brand name ── */}
        <p className="esl-name">
          Eco<span style={{color:"#16a34a"}}>Swap</span>
        </p>

        {/* ── Progress ── */}
        <div className="esl-progress">
          <div className="esl-pct">
            <span ref={countRef} className="esl-pct-num">0</span>
            <span className="esl-pct-sym">%</span>
          </div>
          <div className="esl-bar-track">
            <div ref={barRef} className="esl-bar-fill" style={{width:"0%"}}/>
          </div>
          <p className="esl-footer">Swapping goods, saving the planet...</p>
          <p className="esl-sub-footer">Connecting Swappers...</p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .esl-root {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          padding: 32px 20px 48px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }

        /* Spinner */
        .esl-spinner-wrap {
          position: relative;
          width: 110px;
          height: 110px;
          flex-shrink: 0;
        }
        .esl-ring {
          position: absolute;
          inset: 0;
          width: 110px;
          height: 110px;
        }
        .esl-ring-outer { animation: esl-cw  1.2s linear infinite; }
        .esl-ring-inner { animation: esl-ccw 1.8s linear infinite; }

        .esl-logo-img {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: esl-pulse 2s ease-in-out infinite;
        }
        /* Force the Image element itself to be circular */
        .esl-logo-img img {
          border-radius: 50% !important;
          overflow: hidden;
        }

        @keyframes esl-cw    { to { transform: rotate(360deg);  } }
        @keyframes esl-ccw   { to { transform: rotate(-360deg); } }
        @keyframes esl-pulse {
          0%,100% { opacity: .75; transform: scale(.94); }
          50%     { opacity: 1;   transform: scale(1.04); }
        }

        /* Dots */
        .esl-dots { display: flex; gap: 7px; }
        .esl-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          background: #16a34a;
          animation: esl-dot 1.2s ease-in-out infinite;
        }
        @keyframes esl-dot {
          0%,80%,100% { transform: scale(.5); opacity: .3; }
          40%          { transform: scale(1.2); opacity: 1;  }
        }

        /* Brand name */
        .esl-name {
          font-size: 15px; font-weight: 700;
          color: rgba(22,163,74,.65); margin: 0;
          letter-spacing: .5px;
        }

        /* Progress */
        .esl-progress {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          width: 100%;
          max-width: 280px;
        }
        .esl-pct { display: flex; align-items: baseline; gap: 1px; }
        .esl-pct-num {
          font-size: clamp(28px, 7vw, 36px);
          font-weight: 900;
          color: #16a34a;
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .esl-pct-sym { font-size: 18px; font-weight: 700; color: #22c55e; }

        .esl-bar-track {
          width: 100%; height: 4px;
          background: rgba(22,163,74,.15);
          border-radius: 100px;
          overflow: hidden;
        }
        .esl-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #16a34a, #22c55e);
          border-radius: 100px;
          transition: width .2s ease-out;
        }
        .esl-footer {
          font-size: 13px; font-weight: 600;
          color: var(--text, #1a1a1a); margin: 0; opacity: .7;
        }
        .esl-sub-footer {
          font-size: 11px; color: var(--muted, #9ca3af); margin: 0;
          animation: esl-fade 2.5s ease-in-out infinite;
        }
        @keyframes esl-fade { 0%,100%{opacity:.5} 50%{opacity:1} }
      `}} />
    </div>
  );
}
