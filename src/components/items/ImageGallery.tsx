"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface Props {
  images: string[];
  title:  string;
}

export default function ImageGallery({ images, title }: Props) {
  const [active,     setActive]     = useState(0);
  const [zoomed,     setZoomed]     = useState(false);
  const [zoomActive, setZoomActive] = useState(0);
  const [sliding,    setSliding]    = useState<"left" | "right" | null>(null);

  // Touch / swipe state
  const touchStartX  = useRef<number | null>(null);
  const touchStartY  = useRef<number | null>(null);
  const isDragging   = useRef(false);

  const hasImages = images.length > 0;
  const count     = images.length;

  // ── navigation ──────────────────────────────────────────────────────────────
  const goTo = useCallback((idx: number, dir: "left" | "right") => {
    if (idx === active || sliding) return;
    setSliding(dir);
    setTimeout(() => {
      setActive(idx);
      setSliding(null);
    }, 220);
  }, [active, sliding]);

  const prev = useCallback(() => goTo((active - 1 + count) % count, "right"), [active, count, goTo]);
  const next = useCallback(() => goTo((active + 1)          % count, "left"),  [active, count, goTo]);

  // Lightbox navigation (independent index)
  const zoomPrev = () => setZoomActive((z) => (z - 1 + count) % count);
  const zoomNext = () => setZoomActive((z) => (z + 1)          % count);

  const openZoom = (idx: number) => { setZoomActive(idx); setZoomed(true); };

  // ── keyboard ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!zoomed) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft")  zoomPrev();
      if (e.key === "ArrowRight") zoomNext();
      if (e.key === "Escape")     setZoomed(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [zoomed]);

  // Lock body scroll when lightbox open
  useEffect(() => {
    document.body.style.overflow = zoomed ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [zoomed]);

  // ── touch / swipe ─────────────────────────────────────────────────────────
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isDragging.current  = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy)) isDragging.current = true;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!isDragging.current || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 40) dx < 0 ? next() : prev();
    touchStartX.current = null;
    isDragging.current  = false;
  };

  // ── slide animation style ─────────────────────────────────────────────────
  const slideStyle: React.CSSProperties = {
    transform:  sliding === "left"  ? "translateX(-6%)"
              : sliding === "right" ? "translateX(6%)"
              : "translateX(0)",
    opacity:    sliding ? 0 : 1,
    transition: sliding ? "transform .22s ease, opacity .22s ease" : "transform .22s ease, opacity .22s ease",
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", userSelect: "none" }}>

        {/* ── Main image ─────────────────────────────────────────────────────── */}
        <div
          style={{
            width: "100%", aspectRatio: "4/3", borderRadius: "20px",
            overflow: "hidden", background: "#f3f4f6",
            border: "1px solid rgba(0,0,0,.07)",
            position: "relative", cursor: hasImages ? "zoom-in" : "default",
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onClick={() => hasImages && openZoom(active)}
        >
          {hasImages ? (
            <>
              {/* Image with slide animation */}
              <img
                key={active}
                src={images[active]}
                alt={`${title} — photo ${active + 1}`}
                style={{
                  width: "100%", height: "100%", objectFit: "cover",
                  display: "block",
                  ...slideStyle,
                }}
              />

              {/* Image counter pill */}
              {count > 1 && (
                <div style={{
                  position: "absolute", top: "12px", right: "12px",
                  background: "rgba(0,0,0,.52)", backdropFilter: "blur(6px)",
                  borderRadius: "100px", padding: "4px 10px",
                  fontSize: "11px", fontWeight: 700, color: "white",
                  display: "flex", alignItems: "center", gap: "4px",
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{display:"inline",marginRight:"4px"}}><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>{active + 1} / {count}
                </div>
              )}

              {/* Zoom hint */}
              <div style={{
                position: "absolute", bottom: "12px", right: "12px",
                background: "rgba(0,0,0,.42)", backdropFilter: "blur(6px)",
                borderRadius: "8px", padding: "5px 10px",
                fontSize: "11px", fontWeight: 600, color: "white",
                display: "flex", alignItems: "center", gap: "4px",
                pointerEvents: "none",
              }}>
                Tap to zoom
              </div>

              {/* Prev arrow */}
              {count > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); prev(); }}
                  style={{
                    position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)",
                    width: "34px", height: "34px", borderRadius: "50%",
                    background: "rgba(255,255,255,.88)", border: "none",
                    boxShadow: "0 2px 8px rgba(0,0,0,.15)",
                    cursor: "pointer", fontSize: "16px", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#1f2937", transition: "background .15s",
                    zIndex: 2,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "white")}
                  onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,.88)")}
                >‹</button>
              )}

              {/* Next arrow */}
              {count > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); next(); }}
                  style={{
                    position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)",
                    width: "34px", height: "34px", borderRadius: "50%",
                    background: "rgba(255,255,255,.88)", border: "none",
                    boxShadow: "0 2px 8px rgba(0,0,0,.15)",
                    cursor: "pointer", fontSize: "16px", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "#1f2937", transition: "background .15s",
                    zIndex: 2,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "white")}
                  onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,.88)")}
                >›</button>
              )}
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "#9ca3af" }}>
              <div style={{ display:"flex", justifyContent:"center", marginBottom:"8px" }}><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.2}}><path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg></div>
              <div style={{ fontSize: "13px", fontWeight: 500 }}>No Image Available</div>
            </div>
          )}
        </div>

        {/* ── Dot indicators (mobile-friendly) ─────────────────────────────── */}
        {count > 1 && count <= 5 && (
          <div style={{ display: "flex", justifyContent: "center", gap: "6px" }}>
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i, i > active ? "left" : "right")}
                style={{
                  width:  i === active ? "20px" : "7px",
                  height: "7px",
                  borderRadius: "100px",
                  background: i === active ? "#16a34a" : "#d1d5db",
                  border: "none", cursor: "pointer", padding: 0,
                  transition: "all .25s ease",
                }}
              />
            ))}
          </div>
        )}

        {/* ── Thumbnails ───────────────────────────────────────────────────── */}
        {count > 1 && (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {images.map((src, i) => (
              <button
                key={i}
                onClick={() => goTo(i, i > active ? "left" : "right")}
                style={{
                  width: "68px", height: "68px", borderRadius: "12px",
                  overflow: "hidden", padding: 0, cursor: "pointer",
                  border: i === active ? "2.5px solid #16a34a" : "2px solid #e5e7eb",
                  flexShrink: 0, background: "none",
                  transition: "border-color .15s, transform .15s",
                  transform: i === active ? "scale(1.05)" : "scale(1)",
                  outline: "none",
                  position: "relative",
                }}
                onMouseEnter={e => { if (i !== active) (e.currentTarget as HTMLButtonElement).style.borderColor = "#86efac"; }}
                onMouseLeave={e => { if (i !== active) (e.currentTarget as HTMLButtonElement).style.borderColor = "#e5e7eb"; }}
              >
                <img src={src} alt={`${title} thumbnail ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                {/* Active overlay shine */}
                {i === active && (
                  <div style={{ position: "absolute", inset: 0, border: "2px solid rgba(255,255,255,.5)", borderRadius: "10px", pointerEvents: "none" }} />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ══ Lightbox ══════════════════════════════════════════════════════════ */}
      {zoomed && hasImages && (
        <div
          onClick={() => setZoomed(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,.92)", backdropFilter: "blur(10px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "24px",
            animation: "fadeIn .2s ease",
          }}
        >
          {/* Image */}
          <img
            src={images[zoomActive]}
            alt={`${title} — photo ${zoomActive + 1}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "90vw", maxHeight: "88vh",
              borderRadius: "16px", objectFit: "contain",
              boxShadow: "0 32px 80px rgba(0,0,0,.6)",
              cursor: "default",
              animation: "scaleIn .2s ease",
            }}
          />

          {/* Close button */}
          <button
            onClick={() => setZoomed(false)}
            style={{
              position: "absolute", top: "20px", right: "20px",
              width: "42px", height: "42px", borderRadius: "50%",
              background: "rgba(255,255,255,.12)", border: "1.5px solid rgba(255,255,255,.2)",
              color: "white", fontSize: "18px", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background .15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,.22)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,.12)")}
          >✕</button>

          {/* Prev arrow */}
          {count > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); zoomPrev(); }}
              style={{
                position: "absolute", left: "20px", top: "50%", transform: "translateY(-50%)",
                width: "48px", height: "48px", borderRadius: "50%",
                background: "rgba(255,255,255,.12)", border: "1.5px solid rgba(255,255,255,.2)",
                color: "white", fontSize: "22px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background .15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,.22)")}
              onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,.12)")}
            >‹</button>
          )}

          {/* Next arrow */}
          {count > 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); zoomNext(); }}
              style={{
                position: "absolute", right: "20px", top: "50%", transform: "translateY(-50%)",
                width: "48px", height: "48px", borderRadius: "50%",
                background: "rgba(255,255,255,.12)", border: "1.5px solid rgba(255,255,255,.2)",
                color: "white", fontSize: "22px", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "background .15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,.22)")}
              onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,.12)")}
            >›</button>
          )}

          {/* Counter + thumbnail strip at bottom */}
          <div style={{
            position: "absolute", bottom: "20px", left: "50%", transform: "translateX(-50%)",
            display: "flex", flexDirection: "column", alignItems: "center", gap: "10px",
          }}>
            {/* Thumbnail strip */}
            {count > 1 && (
              <div style={{ display: "flex", gap: "6px" }}>
                {images.map((src, i) => (
                  <button
                    key={i}
                    onClick={(e) => { e.stopPropagation(); setZoomActive(i); }}
                    style={{
                      width: "44px", height: "44px", borderRadius: "8px",
                      overflow: "hidden", padding: 0, cursor: "pointer",
                      border: i === zoomActive ? "2px solid white" : "2px solid rgba(255,255,255,.25)",
                      opacity: i === zoomActive ? 1 : 0.55,
                      transition: "all .15s", background: "none",
                      transform: i === zoomActive ? "scale(1.1)" : "scale(1)",
                    }}
                  >
                    <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </button>
                ))}
              </div>
            )}

            {/* Counter pill */}
            <div style={{
              background: "rgba(0,0,0,.5)", color: "white",
              borderRadius: "100px", padding: "4px 14px",
              fontSize: "12px", fontWeight: 600,
            }}>
              {zoomActive + 1} / {count}
            </div>
          </div>

          {/* Keyboard hint */}
          <div style={{
            position: "absolute", top: "20px", left: "50%", transform: "translateX(-50%)",
            background: "rgba(0,0,0,.4)", color: "rgba(255,255,255,.6)",
            borderRadius: "100px", padding: "4px 14px", fontSize: "11px", fontWeight: 500,
            display: "flex", alignItems: "center", gap: "6px",
          }}>
            <span>← → to navigate</span>
            <span style={{ opacity: .4 }}>·</span>
            <span>Esc to close</span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn  { from { opacity: 0 } to { opacity: 1 } }
        @keyframes scaleIn { from { transform: scale(.94); opacity: 0 } to { transform: scale(1); opacity: 1 } }
      `}</style>
    </>
  );
}