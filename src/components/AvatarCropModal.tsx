"use client";
/**
 * AvatarCropModal — professional image cropper modal.
 * Lets the user drag to reposition and zoom to choose what
 * area of their photo appears in the profile circle.
 * No external libraries — pure canvas + pointer events.
 */
import { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  file:        File;
  onSave:      (croppedBlob: Blob) => void;
  onCancel:    () => void;
  uploading?:  boolean;
}

const SIZE = 320; // canvas output size in px

export default function AvatarCropModal({ file, onSave, onCancel, uploading }: Props) {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const previewRef   = useRef<HTMLCanvasElement>(null);
  const imgRef       = useRef<HTMLImageElement | null>(null);
  const dragging     = useRef(false);
  const lastPos      = useRef({ x: 0, y: 0 });

  const [zoom,      setZoom]      = useState(1);
  const [offset,    setOffset]    = useState({ x: 0, y: 0 });
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgSize,   setImgSize]   = useState({ w: 0, h: 0 });

  // Load the image
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
      // Start centered
      setOffset({ x: 0, y: 0 });
      setZoom(1);
      setImgLoaded(true);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Draw canvas whenever zoom/offset changes
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img    = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Scale to fit, then apply zoom
    const base = Math.min(SIZE / img.naturalWidth, SIZE / img.naturalHeight);
    const scale = base * zoom;
    const drawW = img.naturalWidth  * scale;
    const drawH = img.naturalHeight * scale;

    // Clamp offset so image always covers the circle
    const maxOX = Math.max(0, (drawW - SIZE) / 2);
    const maxOY = Math.max(0, (drawH - SIZE) / 2);
    const clampedX = Math.max(-maxOX, Math.min(maxOX, offset.x));
    const clampedY = Math.max(-maxOY, Math.min(maxOY, offset.y));

    const x = (SIZE - drawW) / 2 + clampedX;
    const y = (SIZE - drawH) / 2 + clampedY;

    // Background
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Draw image
    ctx.drawImage(img, x, y, drawW, drawH);

    // Dark overlay outside circle
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, SIZE, SIZE);
    // Cut out circle
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Circle border
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth   = 2.5;
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Update mini preview
    const prev = previewRef.current;
    if (prev) {
      const pc  = prev.getContext("2d")!;
      const ps  = prev.width;
      pc.clearRect(0, 0, ps, ps);
      // Draw only the circular area from main canvas
      pc.save();
      pc.beginPath();
      pc.arc(ps / 2, ps / 2, ps / 2, 0, Math.PI * 2);
      pc.clip();
      pc.drawImage(canvas, 0, 0, SIZE, SIZE, 0, 0, ps, ps);
      pc.restore();
    }
  }, [zoom, offset, imgLoaded]);

  useEffect(() => { draw(); }, [draw]);

  // Pointer drag handlers
  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    lastPos.current  = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
  };
  const onPointerUp = () => { dragging.current = false; };

  // Export cropped circle as PNG blob
  const handleSave = () => {
    const out = document.createElement("canvas");
    out.width  = SIZE;
    out.height = SIZE;
    const ctx = out.getContext("2d")!;
    const img = imgRef.current;
    if (!img) return;

    const base  = Math.min(SIZE / img.naturalWidth, SIZE / img.naturalHeight);
    const scale = base * zoom;
    const drawW = img.naturalWidth  * scale;
    const drawH = img.naturalHeight * scale;
    const maxOX = Math.max(0, (drawW - SIZE) / 2);
    const maxOY = Math.max(0, (drawH - SIZE) / 2);
    const clampedX = Math.max(-maxOX, Math.min(maxOX, offset.x));
    const clampedY = Math.max(-maxOY, Math.min(maxOY, offset.y));
    const x = (SIZE - drawW) / 2 + clampedX;
    const y = (SIZE - drawH) / 2 + clampedY;

    // Clip to circle then draw
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, x, y, drawW, drawH);

    out.toBlob(blob => { if (blob) onSave(blob); }, "image/jpeg", 0.92);
  };

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:9999,
      background:"rgba(0,0,0,.75)", backdropFilter:"blur(8px)",
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:"16px",
    }} onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>

      <div style={{
        background:"var(--card)", borderRadius:"24px",
        border:"1px solid var(--border)",
        width:"100%", maxWidth:"460px",
        boxShadow:"0 24px 64px rgba(0,0,0,.4)",
        overflow:"hidden",
      }}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 20px 14px", borderBottom:"1px solid var(--border)" }}>
          <div>
            <p style={{ fontSize:"16px", fontWeight:900, color:"var(--text)", margin:0 }}>Edit Profile Photo</p>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:"2px 0 0" }}>Drag to reposition · Scroll or slide to zoom</p>
          </div>
          <button onClick={onCancel} style={{ width:"32px", height:"32px", borderRadius:"10px", border:"none", background:"var(--hover)", color:"var(--muted)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"18px" }}>×</button>
        </div>

        {/* Canvas crop area */}
        <div style={{ padding:"20px", display:"flex", flexDirection:"column", alignItems:"center", gap:"16px" }}>
          <div style={{ position:"relative", borderRadius:"16px", overflow:"hidden", background:"#111", cursor: imgLoaded ? "grab" : "default", userSelect:"none" }}
            onPointerDown={imgLoaded ? onPointerDown : undefined}
            onPointerMove={imgLoaded ? onPointerMove : undefined}
            onPointerUp={imgLoaded ? onPointerUp : undefined}
            onPointerLeave={imgLoaded ? onPointerUp : undefined}
          >
            <canvas ref={canvasRef} width={SIZE} height={SIZE}
              style={{ display:"block", width:"100%", maxWidth:"320px", touchAction:"none" }}
              onWheel={e => {
                e.preventDefault();
                setZoom(z => Math.max(1, Math.min(4, z - e.deltaY * 0.005)));
              }}
            />
            {!imgLoaded && (
              <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg style={{animation:"crop-spin .8s linear infinite"}} width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
              </div>
            )}
          </div>

          {/* Zoom slider */}
          <div style={{ width:"100%", display:"flex", alignItems:"center", gap:"10px" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="range" min="1" max="4" step="0.01" value={zoom}
              onChange={e => setZoom(Number(e.target.value))}
              style={{ flex:1, accentColor:"#16a34a", cursor:"pointer" }}
            />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </div>

          {/* Preview row */}
          <div style={{ display:"flex", alignItems:"center", gap:"12px", padding:"12px 16px", background:"var(--hover)", borderRadius:"14px", width:"100%" }}>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:0, fontWeight:600, flexShrink:0 }}>Preview</p>
            <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
              {[56, 40, 28].map(s => (
                <div key={s} style={{ borderRadius:"50%", overflow:"hidden", flexShrink:0, border:"2px solid var(--border)" }}>
                  <canvas ref={s === 56 ? previewRef : undefined} width={s} height={s}
                    style={{ display:"block" }}
                    key={`prev-${s}`}
                  />
                </div>
              ))}
            </div>
            <p style={{ fontSize:"11px", color:"var(--muted)", margin:0, marginLeft:"auto" }}>Navbar · Chat · Feed</p>
          </div>
        </div>

        {/* Footer actions */}
        <div style={{ padding:"0 20px 20px", display:"flex", gap:"10px" }}>
          <button onClick={onCancel}
            style={{ flex:1, padding:"12px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={!imgLoaded || uploading}
            style={{ flex:2, padding:"12px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, cursor: imgLoaded && !uploading ? "pointer" : "not-allowed", opacity: !imgLoaded || uploading ? 0.7 : 1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
            {uploading
              ? <><svg style={{animation:"crop-spin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".25"/><path d="M12 2a10 10 0 019.8 8"/></svg>Saving...</>
              : <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>Save Photo</>
            }
          </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `@keyframes crop-spin { to { transform: rotate(360deg); } }` }} />
    </div>
  );
}
