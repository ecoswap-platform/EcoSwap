"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useLanguage } from "@/providers/language.context";

const SLIDE_KEYS = [
  { id:1, tagKey:"hero.tag1", slideKey:"heroSlides.slide1", href1:"/items",    href2:"/how-it-works", stats:[{val:"12K+"},{val:"4.8K"},{val:"98%"}], gradient:"linear-gradient(135deg, #052e1a 0%, #166534 50%, #22c55e 100%)", emoji:"♻️" },
  { id:2, tagKey:"hero.tag2", slideKey:"heroSlides.slide2", href1:"/items/add",href2:"/how-it-works", stats:[{val:"2 min"},{val:"Free"},{val:"Local"}],  gradient:"linear-gradient(135deg, #1e1b4b 0%, #4338ca 55%, #818cf8 100%)", emoji:"📦" },
  { id:3, tagKey:"hero.tag3", slideKey:"heroSlides.slide3", href1:"/signup",   href2:"/about",        stats:[{val:"500kg"},{val:"10K+"},{val:"0₹"}],   gradient:"linear-gradient(135deg, #1c1917 0%, #92400e 50%, #f59e0b 100%)", emoji:"🌍" },
  { id:4, tagKey:"hero.tag4", slideKey:"heroSlides.slide4", href1:"/signup",   href2:"/items",        stats:[{val:"200+"},{val:"4.9★"},{val:"24h"}],   gradient:"linear-gradient(135deg, #0c1a2e 0%, #0e4d7e 55%, #38bdf8 100%)", emoji:"🤝" },
];

const INTERVAL = 5000;

export default function HeroBanner() {
  const { t } = useLanguage();
  const [current,   setCurrent]   = useState(0);
  const [animating, setAnimating] = useState(false);
  const [direction, setDirection] = useState<"left"|"right">("left");

  const goTo = useCallback((idx: number, dir: "left"|"right" = "left") => {
    if (animating || idx === current) return;
    setDirection(dir);
    setAnimating(true);
    setTimeout(() => { setCurrent(idx); setAnimating(false); }, 400);
  }, [animating, current]);

  useEffect(() => {
    const tm = setInterval(() => goTo((current + 1) % SLIDE_KEYS.length, "left"), INTERVAL);
    return () => clearInterval(tm);
  }, [current, goTo]);

  const sk = SLIDE_KEYS[current];
  const slide = {
    ...sk,
    headline: t(`${sk.slideKey}.headline`),
    accent:   t(`${sk.slideKey}.accent`),
    sub:      t(`${sk.slideKey}.sub`),
    cta1:     { label: t(`${sk.slideKey}.cta1`), href: sk.href1 },
    cta2:     { label: t(`${sk.slideKey}.cta2`), href: sk.href2 },
    stats:    sk.stats.map((s, i) => ({ val: s.val, lbl: t(`${sk.slideKey}.stat${i+1}`) })),
  };

  return (
    <>
      <style>{`
        .hero-root { position:relative; overflow:hidden; min-height:320px; }
        .hero-bg   { position:absolute; inset:0; transition:opacity .45s ease; }
        .hero-deco1 { position:absolute; top:-80px; right:-80px; width:380px; height:380px; border-radius:50%; background:rgba(255,255,255,.06); pointer-events:none; }
        .hero-deco2 { position:absolute; bottom:-60px; left:10%; width:240px; height:240px; border-radius:50%; background:rgba(255,255,255,.04); pointer-events:none; }
        .hero-deco3 { position:absolute; top:20px; left:40%; width:120px; height:120px; border-radius:50%; background:rgba(255,255,255,.03); pointer-events:none; }
        .hero-content { position:relative; z-index:2; max-width:1400px; margin:0 auto; padding:52px 28px 44px; display:grid; grid-template-columns:1fr auto; gap:32px; align-items:center; }
        .hero-tag { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,.15); border:1px solid rgba(255,255,255,.25); border-radius:100px; padding:5px 14px; font-size:12px; font-weight:700; color:rgba(255,255,255,.9); margin-bottom:16px; backdrop-filter:blur(8px); }
        .hero-tag-dot { width:6px; height:6px; border-radius:50%; background:rgba(255,255,255,.7); flex-shrink:0; }
        .hero-headline { font-size:clamp(28px,4vw,48px); font-weight:900; color:white; line-height:1.1; margin:0 0 4px; letter-spacing:-1px; }
        .hero-accent { font-size:clamp(28px,4vw,48px); font-weight:900; color:rgba(255,255,255,.75); line-height:1.1; margin:0 0 16px; letter-spacing:-1px; }
        .hero-sub { font-size:15px; color:rgba(255,255,255,.75); line-height:1.65; max-width:500px; margin:0 0 28px; }
        .hero-ctas { display:flex; gap:12px; flex-wrap:wrap; }
        .hero-cta1 { display:inline-flex; align-items:center; padding:13px 24px; border-radius:14px; background:white; color:#166534; font-size:14px; font-weight:800; text-decoration:none; box-shadow:0 4px 20px rgba(0,0,0,.2); transition:transform .15s, box-shadow .15s; }
        .hero-cta1:hover { transform:translateY(-2px); box-shadow:0 8px 28px rgba(0,0,0,.25); }
        .hero-cta2 { display:inline-flex; align-items:center; padding:13px 24px; border-radius:14px; background:rgba(255,255,255,.15); color:white; font-size:14px; font-weight:700; text-decoration:none; border:1.5px solid rgba(255,255,255,.3); backdrop-filter:blur(8px); transition:background .15s; }
        .hero-cta2:hover { background:rgba(255,255,255,.22); }
        .hero-stats { display:flex; gap:24px; margin-top:32px; padding-top:24px; border-top:1px solid rgba(255,255,255,.15); }
        .hero-stat-val { font-size:22px; font-weight:900; color:white; line-height:1; }
        .hero-stat-lbl { font-size:11px; color:rgba(255,255,255,.65); margin-top:2px; font-weight:600; }
        .hero-right { font-size:clamp(80px,10vw,140px); line-height:1; filter:drop-shadow(0 8px 24px rgba(0,0,0,.3)); user-select:none; }
        .hero-slide-enter-left  { animation:slideFromRight .4s ease forwards; }
        .hero-slide-enter-right { animation:slideFromLeft  .4s ease forwards; }
        @keyframes slideFromRight { from{opacity:0;transform:translateX(40px)} to{opacity:1;transform:translateX(0)} }
        @keyframes slideFromLeft  { from{opacity:0;transform:translateX(-40px)} to{opacity:1;transform:translateX(0)} }
        .hero-dots { position:absolute; bottom:16px; left:50%; transform:translateX(-50%); display:flex; gap:8px; z-index:10; }
        .hero-dot { width:8px; height:8px; border-radius:100px; background:rgba(255,255,255,.35); border:none; cursor:pointer; padding:0; transition:width .3s, background .3s; }
        .hero-dot.active { width:28px; background:white; }
        .hero-arrow { position:absolute; top:50%; transform:translateY(-50%); z-index:10; width:36px; height:36px; border-radius:50%; background:rgba(255,255,255,.18); border:1.5px solid rgba(255,255,255,.3); color:white; font-size:14px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(8px); transition:background .15s; }
        .hero-arrow:hover { background:rgba(255,255,255,.3); }
        .hero-arrow-left  { left:16px; }
        .hero-arrow-right { right:16px; }
        .hero-progress { position:absolute; bottom:0; left:0; height:3px; background:rgba(255,255,255,.5); animation:progressBar ${INTERVAL}ms linear infinite; }
        @keyframes progressBar { from{width:0%} to{width:100%} }
        @media (max-width:640px) {
          .hero-content { grid-template-columns:1fr; padding:36px 20px 52px; }
          .hero-right  { display:none; }
          .hero-stats  { gap:16px; }
        }
      `}</style>

      <div className="hero-root">
        <div className="hero-bg" style={{ background: slide.gradient }} />
        <div className="hero-deco1" />
        <div className="hero-deco2" />
        <div className="hero-deco3" />

        <button className="hero-arrow hero-arrow-left"
          onClick={() => goTo((current - 1 + SLIDE_KEYS.length) % SLIDE_KEYS.length, "right")}>‹</button>
        <button className="hero-arrow hero-arrow-right"
          onClick={() => goTo((current + 1) % SLIDE_KEYS.length, "left")}>›</button>

        <div
          className={`hero-content ${!animating ? (direction === "left" ? "hero-slide-enter-left" : "hero-slide-enter-right") : ""}`}
          key={current}
        >
          <div className="hero-left">
            {/* Tag — use a small dot instead of emoji */}
            <div className="hero-tag">
              <span className="hero-tag-dot" />
              {t(slide.tagKey)}
            </div>
            <h1 className="hero-headline">{slide.headline}</h1>
            <h2 className="hero-accent">{slide.accent}</h2>
            <p className="hero-sub">{slide.sub}</p>
            <div className="hero-ctas">
              <Link href={slide.cta1.href} className="hero-cta1">{slide.cta1.label}</Link>
              <Link href={slide.cta2.href} className="hero-cta2">{slide.cta2.label}</Link>
            </div>
            <div className="hero-stats">
              {slide.stats.map(s => (
                <div key={s.lbl}>
                  <div className="hero-stat-val">{s.val}</div>
                  <div className="hero-stat-lbl">{s.lbl}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Large emoji kept as decorative visual art — not UI text */}
          <div className="hero-right" aria-hidden>{slide.emoji}</div>
        </div>

        <div className="hero-dots">
          {SLIDE_KEYS.map((_, i) => (
            <button key={i} className={`hero-dot${i === current ? " active" : ""}`}
              onClick={() => goTo(i, i > current ? "left" : "right")} />
          ))}
        </div>

        <div className="hero-progress" key={`${current}-progress`} />
      </div>
    </>
  );
}
