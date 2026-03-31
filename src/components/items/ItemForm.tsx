"use client";

import { useLanguage } from "@/providers/language.context";

import { useState, useRef, useCallback, lazy, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PickedLocation } from "@/components/maps/LocationPickerMap";

// Lazy-load the map (it imports Leaflet which is large)
const LocationPickerMap = lazy(() => import("@/components/maps/LocationPickerMap"));

const categories = [
  { label: "Books",            value: "books",          emoji: "📚" },
  { label: "Clothes",          value: "clothes",        emoji: "👕" },
  { label: "Electronics",      value: "electronics",    emoji: "💻" },
  { label: "Furniture",        value: "furniture",      emoji: "🛋️" },
  { label: "Food",             value: "food",           emoji: "🥗" },
  { label: "Vehicles",         value: "vehicles",       emoji: "🚗" },
  { label: "Kitchen",          value: "kitchen",        emoji: "🍳" },
  { label: "Tools",            value: "tools",          emoji: "🔧" },
  { label: "Medical",          value: "medical",        emoji: "💊" },
  { label: "Sports & Fitness", value: "sports-fitness", emoji: "⚽" },
  { label: "Toys & Games",     value: "toys-games",     emoji: "🎮" },
  { label: "Others",           value: "others",         emoji: "🌀" },
];



const MAX_IMAGES  = 5;
const MAX_SIZE_MB = 5;

interface ImageEntry {
  file: File;
  preview: string;
  uploading: boolean;
  error?: string;
  url?: string;
}

function Spinner() {
  return (
    <svg style={{ width:"16px", height:"16px", animation:"if-spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
      <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
      <path   style={{ opacity:.75 }} fill="white" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

export default function ItemForm() {
  const { t } = useLanguage();

  const urgencyOptions = [
  { value: "high",   label: "High",   color: "#ef4444", desc: "Need to swap ASAP"          },
  { value: "medium", label: "Medium", color: "#f59e0b", desc: "Within a few weeks"         },
  { value: "low",    labelKey: "filters.low",    label: "Low",    color: "#22c55e", desc: "No rush, open to offers"    },
];

  const conditionOptions = [
  { value: "new",      labelKey: "items.brandNew",  label: "New",      desc: "Never used",          color: "#16a34a" },
  { value: "like-new", labelKey: "items.likeNew",    label: "Like New", desc: "Used once or twice",  color: "#0891b2" },
  { value: "good",     labelKey: "items.good",       label: "Good",     desc: "Minor signs of use",  color: "#d97706" },
  { value: "fair",     labelKey: "items.fair",       label: "Fair",     desc: "Visible wear & tear", color: "#dc2626" },
];

  const supabase    = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title:       "",
    description: "",
    lookingFor:  "",
    category:    "",
    urgency:     "medium",
    condition:   "good",
  });
  const [location,    setLocation]    = useState<PickedLocation | null>(null);
  const [showMap,     setShowMap]     = useState(false);
  const [images,      setImages]      = useState<ImageEntry[]>([]);
  const [dragOver,    setDragOver]    = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const uploadToSupabase = async (file: File): Promise<string> => {
    const ext      = file.name.split(".").pop();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const path     = `items/${filename}`;
    const { error } = await supabase.storage
      .from("item-images")
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from("item-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const list      = Array.from(files);
      const remaining = MAX_IMAGES - images.length;
      if (remaining <= 0) return;
      const toAdd = list
        .slice(0, remaining)
        .filter((f) => f.type.startsWith("image/") && f.size <= MAX_SIZE_MB * 1024 * 1024);
      if (!toAdd.length) return;

      const entries: ImageEntry[] = toAdd.map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        uploading: true,
      }));
      setImages((prev) => [...prev, ...entries]);

      await Promise.all(
        entries.map(async (entry) => {
          try {
            const url = await uploadToSupabase(entry.file);
            setImages((prev) =>
              prev.map((img) =>
                img.preview === entry.preview ? { ...img, uploading: false, url } : img
              )
            );
          } catch {
            setImages((prev) =>
              prev.map((img) =>
                img.preview === entry.preview
                  ? { ...img, uploading: false, error: "Upload failed" }
                  : img
              )
            );
          }
        })
      );
    },
    [images]
  );

  const removeImage = (preview: string) => {
    setImages((prev) => {
      const e = prev.find((i) => i.preview === preview);
      if (e) URL.revokeObjectURL(e.preview);
      return prev.filter((i) => i.preview !== preview);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (images.some((i) => i.uploading)) {
      setSubmitError(t("form.waitImages"));
      return;
    }
    if (images.some((i) => i.error)) {
      setSubmitError(t("form.imageError"));
      return;
    }
    setSubmitting(true);
    const imageUrls = images.map((i) => i.url).filter(Boolean) as string[];
    const res = await fetch("/api/items", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        images:        imageUrls,
        latitude:      location?.lat  ?? null,
        longitude:     location?.lng  ?? null,
        locationLabel: location?.label ?? null,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.code === "LISTING_LIMIT_REACHED") {
        setSubmitError("🚫 You've reached the 10 active listing limit. Go to your profile and mark some items as traded or delete them first.");
      } else {
        setSubmitError(data.error ?? "Failed to list item. Please try again.");
      }
      return;
    }
    setSubmitted(true);
  };

  /* ── Success screen ──────────────────────────────────────────────────── */
  if (submitted) {
    return (
      <>
        <div className="if-success-wrap">
          <div className="if-success-icon">🌿</div>
          <h3 className="if-success-title">Item Listed!</h3>
          <p className="if-success-sub">Your item has been added to EcoSwap. Swappers nearby will find it soon.</p>
          <button
            className="if-submit-btn"
            style={{ width:"auto", padding:"10px 28px" }}
            onClick={() => {
              setSubmitted(false);
              setImages([]);
              setLocation(null);
              setShowMap(false);
              setForm({ title:"", description:"", lookingFor:"", category:"", urgency:"medium", condition:"good" });
            }}
          >
            + List Another Item
          </button>
        </div>
        <style>{ifCSS}</style>
      </>
    );
  }

  const uploadedCount  = images.filter((i) => i.url && !i.error).length;
  const uploadingCount = images.filter((i) => i.uploading).length;
  const canAddMore     = images.length < MAX_IMAGES;
  const isDisabled     = submitting || images.some((i) => i.uploading);

  return (
    <>
      <div className="if-root">
        <div className="if-banner">
          <span className="if-free-badge">Free to list</span>
          <h2 className="if-banner-h">List Your Item</h2>
          <p className="if-banner-p">Takes under 2 minutes. Reach local swappers instantly.</p>
          <div className="if-dots">
            <div className="if-dot if-dot-active" />
            <div className="if-dot" />
            <div className="if-dot" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="if-card">

          {/* ── Photos ── */}
          <div>
            <div className="if-label-row">
              <span className="if-label">{t("form.photos")}</span>
              <span className="if-hint">{images.length}/{MAX_IMAGES} · max {MAX_SIZE_MB} MB each</span>
            </div>
            {canAddMore && (
              <div
                className={`if-dropzone${dragOver ? " if-dropzone-over" : ""}`}
                style={{ marginBottom: images.length ? "12px" : "0" }}
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
              >
                <div style={{ fontSize:"32px", marginBottom:"8px" }}>📁</div>
                <p className="if-drop-main">Click to select or drag & drop</p>
                <p className="if-drop-sub">PNG, JPG, WEBP · up to {MAX_IMAGES} images</p>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display:"none" }}
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />

            {images.length > 0 && (
              <div className="if-img-grid">
                {images.map((img) => (
                  <div key={img.preview} className="if-img-tile"
                    style={{ borderColor: img.error ? "#fca5a5" : img.uploading ? "#fde68a" : "#bbf7d0" }}>
                    <img src={img.preview} alt="preview" className="if-img-preview" />
                    {img.uploading && (
                      <div className="if-img-overlay">
                        <svg style={{ width:"22px", height:"22px", animation:"if-spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
                          <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
                          <path   style={{ opacity:.75 }} fill="white" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        <span className="if-overlay-txt">Uploading…</span>
                      </div>
                    )}
                    {img.error && (
                      <div className="if-img-overlay" style={{ background:"rgba(220,38,38,.75)" }}>
                        <span className="if-overlay-txt">Upload failed</span>
                      </div>
                    )}
                    {!img.uploading && !img.error && <div className="if-tick">✓</div>}
                    <button type="button" className="if-remove" onClick={() => removeImage(img.preview)}>✕</button>
                  </div>
                ))}
                {canAddMore && (
                  <div className="if-add-more" onClick={() => fileInputRef.current?.click()}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:"var(--muted)"}}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    <span className="if-add-more-lbl">Add more</span>
                  </div>
                )}
              </div>
            )}
            {uploadingCount > 0 && <p className="if-upload-msg" style={{ color:"#b45309" }}>Uploading {uploadingCount} image{uploadingCount > 1 ? "s" : ""}…</p>}
            {uploadingCount === 0 && uploadedCount > 0 && <p className="if-upload-msg" style={{ color:"#15803d" }}>{uploadedCount} image{uploadedCount > 1 ? "s" : ""} ready</p>}
          </div>

          {/* ── Title ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.itemTitle")}</span><span className="if-hint">{t("form.required")}</span></div>
            <input type="text" className="if-input" value={form.title}
              placeholder="e.g. Atomic Habits by James Clear"
              onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>

          {/* ── Description ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.description")}</span><span className="if-hint">{t("form.required")}</span></div>
            <textarea rows={3} className="if-input" value={form.description}
              placeholder="Describe the item — condition, age, any defects…"
              style={{ resize:"none", lineHeight:1.6 }}
              onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>

          {/* ── Looking For ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.lookingFor")}</span><span className="if-hint">{t("form.optional")}</span></div>
            <input type="text" className="if-input if-input-amber" value={form.lookingFor}
              placeholder="e.g. Books, Electronics, Clothes…"
              onChange={(e) => setForm({ ...form, lookingFor: e.target.value })} />
            <p className="if-amber-tip">💡 This helps swappers know what you want and increases your match rate</p>
          </div>

          {/* ── Category ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.category")}</span><span className="if-hint">{t("form.required")}</span></div>
            <div className="if-cat-grid">
              {categories.map((cat) => {
                const active = form.category === cat.value;
                return (
                  <button key={cat.value} type="button"
                    className={`if-cat-btn${active ? " if-cat-active" : ""}`}
                    onClick={() => setForm({ ...form, category: cat.value })}>
                    <span style={{ fontSize:"22px", lineHeight:1 }}>{cat.emoji}</span>
                    <span className={`if-cat-lbl${active ? " if-cat-lbl-on" : ""}`}>{cat.label}</span>
                  </button>
                );
              })}
            </div>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              required tabIndex={-1} aria-hidden
              style={{ position:"absolute", opacity:0, height:0, pointerEvents:"none" }}>
              <option value="" />
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* ── Condition ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.condition")}</span><span className="if-hint">{t("form.required")}</span></div>
            <div className="if-cond-grid">
              {conditionOptions.map((opt) => {
                const active = form.condition === opt.value;
                return (
                  <button key={opt.value} type="button" className="if-cond-btn"
                    style={{ border:`1.5px solid ${active ? opt.color : "var(--border)"}`, background: active ? `${opt.color}20` : "var(--hover)" }}
                    onClick={() => setForm({ ...form, condition: opt.value })}>
                    <span style={{ width:"10px", height:"10px", borderRadius:"50%", flexShrink:0, background:opt.color }} />
                    <span>
                      <span className="if-opt-name" style={{ color: active ? opt.color : "var(--text)" }}>{t(opt.labelKey ?? "") || opt.label}</span>
                      <span className="if-opt-desc">{opt.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Urgency ── */}
          <div>
            <div className="if-label-row"><span className="if-label">{t("form.urgency")}</span><span className="if-hint">{t("form.urgencyHint")}</span></div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"10px" }}>
              {urgencyOptions.map((opt) => {
                const active = form.urgency === opt.value;
                return (
                  <button key={opt.value} type="button" className="if-urg-btn"
                    style={{ border:`1.5px solid ${active ? "#16a34a" : "var(--border)"}`, background: active ? "rgba(22,163,74,.12)" : "var(--hover)" }}
                    onClick={() => setForm({ ...form, urgency: opt.value })}>
                    <span style={{ width:"10px", height:"10px", borderRadius:"50%", flexShrink:0, background:opt.color }} />
                    <span style={{ flex:1 }}>
                      <span className="if-opt-name" style={{ color: active ? "var(--brand)" : "var(--text)" }}>{t(opt.labelKey ?? "") || opt.label}</span>
                      <span className="if-opt-desc" style={{ marginLeft:"8px" }}>{opt.desc}</span>
                    </span>
                    <span className="if-radio" style={{ border:`2px solid ${active ? "#16a34a" : "var(--border)"}`, marginLeft:"auto" }}>
                      {active && <span className="if-radio-dot" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>


          {/* ── MAP LOCATION PICKER ── */}
          <div>
            <div className="if-label-row">
              <span className="if-label">{t("form.pickupLocation")}</span>
              <span className="if-hint">{t("form.locationHint")}</span>
            </div>

            {!showMap ? (
              <button
                type="button"
                onClick={() => setShowMap(true)}
                style={{
                  width:"100%", padding:"14px", borderRadius:"14px",
                  border:"2px dashed var(--border)", background:"var(--hover)",
                  cursor:"pointer", display:"flex", alignItems:"center",
                  justifyContent:"center", gap:"10px",
                  color:"var(--text)", fontSize:"13px", fontWeight:700,
                  transition:"border-color .15s, background .15s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor="#16a34a"; e.currentTarget.style.background="rgba(22,163,74,.06)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.background="var(--hover)"; }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{color:"var(--muted)"}}>
                  <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
                  <line x1="9" y1="3" x2="9" y2="18"/>
                  <line x1="15" y1="6" x2="15" y2="21"/>
                </svg>
                Set pickup location on map
              </button>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
                {/* Header row */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                  <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:600 }}>
                    Click on the map or search for your area
                  </span>
                  <button
                    type="button"
                    onClick={() => { setShowMap(false); setLocation(null); }}
                    style={{ fontSize:"11px", color:"var(--muted)", background:"none", border:"none", cursor:"pointer", fontWeight:700 }}
                  >
                    Remove ✕
                  </button>
                </div>

                <Suspense fallback={
                  <div style={{ height:"280px", borderRadius:"16px", background:"var(--skeleton)", display:"flex", alignItems:"center", justifyContent:"center", gap:"10px" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.3}}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
                    <span style={{ fontSize:"13px", color:"var(--muted)", fontWeight:600 }}>Loading map…</span>
                  </div>
                }>
                  <LocationPickerMap onLocationPick={(loc) => setLocation(loc)} />
                </Suspense>
              </div>
            )}

            {/* Confirm chip when location picked without map open */}
            {location && !showMap && (
              <div style={{
                display:"flex", alignItems:"center", gap:"8px", marginTop:"8px",
                background:"var(--brand-bg, #f0fdf4)", border:"1px solid var(--brand-border, #bbf7d0)",
                borderRadius:"10px", padding:"8px 12px",
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span style={{ flex:1, fontSize:"13px", fontWeight:600, color:"var(--brand-dk, #166534)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{location.label}</span>
                <button type="button" onClick={() => setLocation(null)}
                  style={{ background:"none", border:"none", cursor:"pointer", fontSize:"13px", color:"var(--muted)" }}>✕</button>
              </div>
            )}
          </div>

          <div className="if-divider" />

          {submitError && <div className="if-error">{submitError}</div>}

          <button
            type="submit"
            disabled={isDisabled}
            className="if-submit-btn"
            style={{ opacity: isDisabled ? .65 : 1, cursor: isDisabled ? "not-allowed" : "pointer" }}
          >
            {submitting ? (
              <><Spinner /> Listing your item…</>
            ) : images.some((i) => i.uploading) ? (
              <><Spinner /> Waiting for uploads…</>
            ) : (
              t("form.listItem")
            )}
          </button>

          <p className="if-tos">By listing you agree to EcoSwap's community guidelines</p>
        </form>
      </div>

      <style>{ifCSS}</style>
    </>
  );
}

const ifCSS = `
  @keyframes if-spin { to { transform: rotate(360deg); } }

  .if-root { width: 100%; max-width: 780px; margin: 0 auto; }

  .if-banner     { border-radius: 24px; background: linear-gradient(135deg,#052e1a 0%,#166534 55%,#22c55e 100%); padding: 32px 28px; margin-bottom: 16px; }
  .if-free-badge { display: inline-flex; align-items: center; gap: 6px; background: rgba(255,255,255,.15); border: 1px solid rgba(255,255,255,.25); border-radius: 100px; padding: 4px 12px; font-size: 11px; font-weight: 700; color: white; }
  .if-banner-h   { margin: 12px 0 4px; font-size: 26px; font-weight: 900; color: white; line-height: 1.15; }
  .if-banner-p   { font-size: 14px; color: rgba(255,255,255,.72); margin: 0; }
  .if-dots       { display: flex; gap: 6px; margin-top: 20px; }
  .if-dot        { width: 12px; height: 6px; border-radius: 99px; background: rgba(255,255,255,.3); }
  .if-dot-active { width: 24px; background: white; }

  .if-card { background: var(--card); border-radius: 24px; border: 1px solid var(--border); padding: 32px 36px; box-shadow: 0 2px 16px var(--shadow, rgba(0,0,0,.06)); display: flex; flex-direction: column; gap: 24px; }

  .if-label-row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
  .if-label     { font-size: 13px; font-weight: 700; color: var(--text); }
  .if-hint      { font-size: 11px; color: var(--muted); }

  .if-input { width: 100%; border-radius: 12px; border: 1.5px solid var(--border); background: var(--input-bg, var(--hover)); color: var(--text); padding: 10px 16px; font-size: 14px; outline: none; box-sizing: border-box; font-family: inherit; transition: border-color .15s, box-shadow .15s; }
  .if-input:focus        { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(22,163,74,.14); }
  .if-input::placeholder { color: var(--muted); opacity: 1; }
  .if-input-amber { background: rgba(245,158,11,.08) !important; border-color: rgba(245,158,11,.4) !important; }
  .if-input-amber:focus { border-color: #f59e0b !important; box-shadow: 0 0 0 3px rgba(245,158,11,.14) !important; }
  .if-amber-tip   { margin-top: 5px; font-size: 11px; color: var(--muted); }

  .if-dropzone { border: 2px dashed var(--border); border-radius: 14px; background: var(--hover); padding: 28px 16px; text-align: center; cursor: pointer; transition: border-color .2s, background .2s; }
  .if-dropzone:hover  { border-color: var(--brand); background: rgba(22,163,74,.06); }
  .if-dropzone-over   { border-color: #16a34a !important; background: rgba(22,163,74,.1) !important; }
  .if-drop-main { font-size: 13px; font-weight: 700; color: var(--text); margin: 0 0 4px; }
  .if-drop-sub  { font-size: 11px; color: var(--muted); margin: 0; }

  .if-img-grid    { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; }
  .if-img-tile    { position: relative; border-radius: 12px; overflow: hidden; border: 2px solid; aspect-ratio: 1; background: var(--hover); }
  .if-img-preview { width: 100%; height: 100%; object-fit: cover; display: block; }
  .if-img-overlay { position: absolute; inset: 0; background: rgba(0,0,0,.48); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
  .if-overlay-txt { font-size: 10px; color: white; font-weight: 700; text-align: center; padding: 2px; }
  .if-tick   { position: absolute; top: 6px; left: 6px; width: 18px; height: 18px; border-radius: 50%; background: #16a34a; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; color: white; }
  .if-remove { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border-radius: 50%; background: rgba(0,0,0,.6); border: none; cursor: pointer; color: white; font-size: 12px; font-weight: 900; display: flex; align-items: center; justify-content: center; line-height: 1; }
  .if-add-more     { border-radius: 12px; border: 2px dashed var(--border); aspect-ratio: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; background: var(--hover); gap: 4px; transition: border-color .15s; }
  .if-add-more:hover { border-color: var(--brand); }
  .if-add-more-lbl { font-size: 10px; color: var(--muted); font-weight: 700; }
  .if-upload-msg   { margin-top: 8px; font-size: 11px; font-weight: 600; }

  .if-cat-grid { display: grid; grid-template-columns: repeat(6,1fr); gap: 8px; }
  .if-cat-btn  { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 12px 6px; border-radius: 12px; cursor: pointer; border: 1.5px solid var(--border); background: var(--hover); transition: all .15s; font-family: inherit; }
  .if-cat-btn:hover  { border-color: var(--brand); }
  .if-cat-active     { border-color: #16a34a !important; background: rgba(22,163,74,.12) !important; }
  .if-cat-lbl        { font-size: 10px; font-weight: 700; text-align: center; color: var(--muted); }
  .if-cat-lbl-on     { color: #16a34a; }

  .if-cond-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 10px; }
  .if-cond-btn  { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; cursor: pointer; text-align: left; transition: all .15s; font-family: inherit; }
  .if-urg-btn   { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 14px 12px; border-radius: 14px; cursor: pointer; text-align: left; width: 100%; transition: all .15s; font-family: inherit; }

  .if-opt-name { display: block; font-size: 13px; font-weight: 700; }
  .if-opt-desc { font-size: 11px; color: var(--muted); margin-top: 1px; }

  .if-radio     { width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
  .if-radio-dot { width: 8px; height: 8px; border-radius: 50%; background: #16a34a; }

  .if-range-lbl { font-size: 10px; color: var(--muted); font-weight: 600; }
  .if-divider   { height: 1px; background: var(--border); }
  .if-error     { background: rgba(220,38,38,.1); border: 1px solid rgba(220,38,38,.3); border-radius: 12px; padding: 12px 16px; font-size: 13px; color: #f87171; font-weight: 600; }

  .if-submit-btn { width: 100%; padding: 14px; border-radius: 14px; border: none; background: linear-gradient(135deg,#16a34a,#166534); color: white; font-size: 14px; font-weight: 700; box-shadow: 0 4px 16px rgba(22,163,74,.3); display: flex; align-items: center; justify-content: center; gap: 8px; font-family: inherit; transition: opacity .2s; }
  .if-submit-btn:not(:disabled):hover { opacity: .9; }
  .if-tos { text-align: center; font-size: 11px; color: var(--muted); }

  .if-success-wrap  { width: 100%; max-width: 520px; margin: 0 auto; background: var(--card); border-radius: 24px; border: 1px solid var(--border); padding: 64px 32px; text-align: center; box-shadow: 0 2px 12px var(--shadow, rgba(0,0,0,.06)); }

  @media (max-width:780px) {
    .if-card     { padding: 22px 18px; }
    .if-cat-grid { grid-template-columns: repeat(4,1fr); }
    .if-cond-grid { grid-template-columns: repeat(2,1fr); }
  }
  @media (max-width:480px) {
    .if-card     { padding: 18px 14px; }
    .if-cat-grid { grid-template-columns: repeat(3,1fr); }
    .if-cond-grid { grid-template-columns: 1fr; }
    .if-banner { padding: 24px 18px; }
    .if-banner-h { font-size: 22px; }
  }
  .if-success-icon  { width: 64px; height: 64px; border-radius: 50%; background: rgba(22,163,74,.15); display: flex; align-items: center; justify-content: center; font-size: 28px; margin: 0 auto 16px; }
  .if-success-title { font-size: 20px; font-weight: 800; color: var(--text); margin-bottom: 8px; }
  .if-success-sub   { font-size: 14px; color: var(--muted); margin-bottom: 24px; }
`;