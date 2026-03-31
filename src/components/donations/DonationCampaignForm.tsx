"use client";

import { useLanguage } from "@/providers/language.context";

import { useState, useRef, useCallback, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { PickedLocation } from "@/components/maps/LocationPickerMap";

const LocationPickerMap = lazy(() => import("@/components/maps/LocationPickerMap"));

interface ItemRow { name: string; quantity: number; unit: string; }
interface ImageEntry { file: File; preview: string; uploading: boolean; error?: string; url?: string; }
interface CertEntry  { file: File; name: string;    uploading: boolean; error?: string; url?: string; }


const MAX_IMAGES  = 4;
const MAX_SIZE_MB = 5;

function Spinner({ white = false }: { white?: boolean }) {
  return (
    <svg style={{ width:"16px", height:"16px", animation:"dc-spin 1s linear infinite", flexShrink:0 }} fill="none" viewBox="0 0 24 24">
      <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke={white?"white":"currentColor"} strokeWidth="4" />
      <path style={{ opacity:.75 }} fill={white?"white":"currentColor"} d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

export default function DonationCampaignForm() {
  const { t } = useLanguage();

  // Categories — translated
  const CATEGORIES = [
    t("categories.books"),       // reuse existing keys
    t("categories.clothes"),
    t("categories.electronics"),
    t("categories.food"),
    t("categories.furniture"),
    t("categories.vehicles"),
    t("categories.kitchen"),
    t("categories.tools"),
    t("categories.medical"),
    t("categories.sportsFitness"),
    t("categories.toysGames"),
    t("categories.others"),
    "General","Stationery",      // extra donation-specific ones (EN only)
  ];
  const URGENCY_OPTIONS = [
    { value:"low",    label:t("filters.low")    + " – " + t("form.urgencyLow") },
    { value:"medium", label:t("filters.medium") + " – " + t("form.urgencyMedium") },
    { value:"high",   label:t("filters.high")   + " – " + t("form.urgencyHigh") },
  ];
  const router   = useRouter();
  const supabase = createClient();
  const imgInputRef  = useRef<HTMLInputElement>(null);
  const certInputRef = useRef<HTMLInputElement>(null);

  // ── Form state ─────────────────────────────────────────────────────────
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [category,    setCategory]    = useState("General");
  const [urgency,     setUrgency]     = useState("medium");
  const [location,    setLocation]    = useState<PickedLocation | null>(null);
  const [items,       setItems]       = useState<ItemRow[]>([{ name:"", quantity:1, unit:"pcs" }]);
  const [images,      setImages]      = useState<ImageEntry[]>([]);
  const [certs,       setCerts]       = useState<CertEntry[]>([]);
  const [showMap,     setShowMap]     = useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [submitted,   setSubmitted]   = useState(false);

  // ── Upload helpers ─────────────────────────────────────────────────────
  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const ext      = file.name.split(".").pop();
    const filename = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const bucket   = folder === "certs" ? "donation-certs" : "donation-images";
    const { error } = await supabase.storage
      .from(bucket).upload(filename, file, { cacheControl:"3600", upsert:false });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from(bucket).getPublicUrl(filename);
    return data.publicUrl;
  };

  // ── Image upload ───────────────────────────────────────────────────────
  const addImages = useCallback(async (files: FileList | File[]) => {
    const list      = Array.from(files);
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return;
    const toAdd = list.slice(0, remaining)
      .filter(f => f.type.startsWith("image/") && f.size <= MAX_SIZE_MB * 1024 * 1024);
    if (!toAdd.length) return;
    const entries: ImageEntry[] = toAdd.map(file => ({ file, preview: URL.createObjectURL(file), uploading: true }));
    setImages(prev => [...prev, ...entries]);
    await Promise.all(entries.map(async entry => {
      try {
        const url = await uploadFile(entry.file, "images");
        setImages(prev => prev.map(i => i.preview === entry.preview ? { ...i, uploading:false, url } : i));
      } catch {
        setImages(prev => prev.map(i => i.preview === entry.preview ? { ...i, uploading:false, error:"Upload failed" } : i));
      }
    }));
  }, [images]);

  const removeImage = (preview: string) => {
    setImages(prev => { const e = prev.find(i => i.preview === preview); if (e) URL.revokeObjectURL(e.preview); return prev.filter(i => i.preview !== preview); });
  };

  // ── Certificate upload ─────────────────────────────────────────────────
  const addCert = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) { setError("Certificate file must be under 10 MB."); return; }
    const entry: CertEntry = { file, name: file.name, uploading: true };
    setCerts(prev => [...prev, entry]);
    try {
      const url = await uploadFile(file, "certs");
      setCerts(prev => prev.map(c => c.name === file.name ? { ...c, uploading:false, url } : c));
    } catch {
      setCerts(prev => prev.map(c => c.name === file.name ? { ...c, uploading:false, error:"Upload failed" } : c));
    }
  };

  // ── Item row helpers ───────────────────────────────────────────────────
  const addItem    = () => setItems(p => [...p, { name:"", quantity:1, unit:"pcs" }]);
  const removeItem = (i: number) => setItems(p => p.filter((_, j) => j !== i));
  const updateItem = (i: number, f: keyof ItemRow, v: string | number) =>
    setItems(p => p.map((r, j) => j === i ? { ...r, [f]: v } : r));

  // ── Submit ─────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const validItems = items.filter(it => it.name.trim().length > 0);
    if (!title.trim())         { setError("Campaign title is required."); return; }
    if (validItems.length === 0) { setError("Add at least one item requirement."); return; }
    if (images.some(i => i.uploading) || certs.some(c => c.uploading)) {
      setError("Please wait for all uploads to finish."); return;
    }
    setLoading(true);
    try {
      const imageUrls = images.map(i => i.url).filter(Boolean) as string[];
      const certUrls  = certs.map(c => c.url).filter(Boolean) as string[];
      const res = await fetch("/api/donations", {
        method:"POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({
          title:       title.trim(),
          description: description.trim(),
          category,    urgency,
          location:    location?.label ?? "",
          latitude:    location?.lat   ?? null,
          longitude:   location?.lng   ?? null,
          image_url:   imageUrls[0]    ?? "",
          images:      imageUrls,
          certificates: certUrls,
          items:       validItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "CAMPAIGN_LIMIT_REACHED") {
          throw new Error("🚫 You've reached the 10 active campaign limit. Fulfill or delete existing campaigns from your profile first.");
        }
        throw new Error(data.error ?? "Failed to create campaign.");
      }
      router.push(`/donations/${data.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputCls = `
    w-full px-3.5 py-2.5 rounded-xl text-sm font-medium
    bg-(--input-bg) border border-(--input-border)
    text-(--text) placeholder:text-(--muted2)
    outline-none focus:border-(--brand) transition-colors duration-150
  `;

  const canAddMore     = images.length < MAX_IMAGES;
  const uploadingCount = images.filter(i => i.uploading).length;
  const uploadedCount  = images.filter(i => i.url && !i.error).length;

  return (
    <div className="dcf-root">

      {/* ── Header banner ── */}
      <div className="dcf-banner">
        <span className="dcf-badge">{t("form.communityGiving")}</span>
        <h2 className="dcf-banner-title">Post a Donation Campaign</h2>
        <p className="dcf-banner-sub">Help your community by collecting essential items for those in need.</p>
      </div>

      <form onSubmit={handleSubmit} className="dcf-form">

        {/* ════════════════════════════════════
            SECTION 1 — Campaign Photos
        ════════════════════════════════════ */}
        <div className="dcf-section">
          <div className="dcf-section-hdr">
            <span className="dcf-section-num">1</span>
            <div>
              <h3 className="dcf-section-title">Campaign Photos</h3>
              <p className="dcf-section-sub">Add photos to make your campaign more trustworthy</p>
            </div>
            <span className="dcf-section-count">{images.length}/{MAX_IMAGES}</span>
          </div>

          {canAddMore && (
            <div onClick={() => imgInputRef.current?.click()} className="dcf-dropzone">
              <div style={{ display:"flex", justifyContent:"center", marginBottom:"10px" }}><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.2}}><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg></div>
              <p className="dcf-drop-main">Click to upload images</p>
              <p className="dcf-drop-sub">PNG, JPG · up to {MAX_IMAGES} photos · {MAX_SIZE_MB} MB each</p>
            </div>
          )}
          <input ref={imgInputRef} type="file" accept="image/*" multiple style={{ display:"none" }}
            onChange={e => { if (e.target.files) addImages(e.target.files); e.target.value = ""; }} />

          {images.length > 0 && (
            <div className="dcf-img-grid">
              {images.map(img => (
                <div key={img.preview} className="dcf-img-tile"
                  style={{ borderColor: img.error ? "#fca5a5" : img.uploading ? "#fde68a" : "#bbf7d0" }}>
                  <img src={img.preview} alt="preview" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} />
                  {img.uploading && (
                    <div className="dcf-img-overlay"><Spinner white /></div>
                  )}
                  {!img.uploading && !img.error && (
                    <div className="dcf-img-tick">✓</div>
                  )}
                  <button type="button" onClick={() => removeImage(img.preview)} className="dcf-img-remove">✕</button>
                </div>
              ))}
              {canAddMore && (
                <div onClick={() => imgInputRef.current?.click()} className="dcf-img-add">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{color:"var(--muted)"}}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  <span className="dcf-img-add-lbl">Add more</span>
                </div>
              )}
            </div>
          )}
          {uploadingCount > 0 && <p className="dcf-upload-msg" style={{ color:"#b45309" }}>Uploading {uploadingCount} image{uploadingCount > 1 ? "s" : ""}…</p>}
          {uploadingCount === 0 && uploadedCount > 0 && <p className="dcf-upload-msg" style={{ color:"#15803d" }}>{uploadedCount} image{uploadedCount > 1 ? "s" : ""} ready</p>}
        </div>

        {/* ════════════════════════════════════
            SECTION 2 — Campaign Info
        ════════════════════════════════════ */}
        <div className="dcf-section">
          <div className="dcf-section-hdr">
            <span className="dcf-section-num">2</span>
            <div>
              <h3 className="dcf-section-title">Campaign Info</h3>
              <p className="dcf-section-sub">{t("form.donationPurposeHint")}</p>
            </div>
          </div>

          <div className="dcf-field">
            <div className="dcf-label-row">
              <label className="dcf-label">{t("form.campaignTitle")} <span className="dcf-required">*</span></label>
              <span className="dcf-hint">{title.length}/120</span>
            </div>
            <input type="text" className="dcf-input" placeholder={t("form.campaignTitlePlaceholder")}
              value={title} onChange={e => setTitle(e.target.value)} maxLength={120} required />
          </div>

          <div className="dcf-field">
            <div className="dcf-label-row">
              <label className="dcf-label">{t("form.description")}</label>
              <span className="dcf-hint">{t("form.optional")}</span>
            </div>
            <textarea className="dcf-input dcf-textarea" rows={4}
              placeholder={t("form.campaignDescPlaceholder")}
              value={description} onChange={e => setDescription(e.target.value)} maxLength={600} />
          </div>

          {/* Category + Urgency side by side */}
          <div className="dcf-two-col">
            <div className="dcf-field">
              <label className="dcf-label">{t("form.category")} <span className="dcf-required">*</span></label>
              <div className="dcf-cat-grid">
                {CATEGORIES.map(cat => (
                  <button key={cat} type="button"
                    onClick={() => setCategory(cat)}
                    className={`dcf-cat-btn${category === cat ? " dcf-cat-active" : ""}`}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="dcf-field">
              <label className="dcf-label">{t("form.urgency")} <span className="dcf-required">*</span></label>
              <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
                {URGENCY_OPTIONS.map(opt => (
                  <button key={opt.value} type="button"
                    onClick={() => setUrgency(opt.value)}
                    className={`dcf-urg-btn${urgency === opt.value ? " dcf-urg-active" : ""}`}>
                    <span className="dcf-urg-dot"
                      style={{ background: opt.value==="high" ? "#ef4444" : opt.value==="medium" ? "#f59e0b" : "#22c55e" }} />
                    <span>{opt.label}</span>
                    {urgency === opt.value && <span className="dcf-urg-check">✓</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════
            SECTION 3 — Location
        ════════════════════════════════════ */}
        <div className="dcf-section">
          <div className="dcf-section-hdr">
            <span className="dcf-section-num">3</span>
            <div>
              <h3 className="dcf-section-title">{t("form.pickupLocation")}</h3>
              <p className="dcf-section-sub">{t("form.locationDonationHint")}</p>
            </div>
          </div>

          {!showMap ? (
            <button type="button" onClick={() => setShowMap(true)} className="dcf-map-trigger">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{color:"var(--muted)"}}>
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
                <line x1="9" y1="3" x2="9" y2="18"/>
                <line x1="15" y1="6" x2="15" y2="21"/>
              </svg>
              <span>{t("form.setLocationMap")}</span>
            </button>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <span className="dcf-hint">{t("form.mapSearchHint")}</span>
                <button type="button" onClick={() => { setShowMap(false); setLocation(null); }}
                  style={{ fontSize:"12px", fontWeight:700, color:"#dc2626", background:"none", border:"none", cursor:"pointer" }}>
                  {t("common.cancel")} ✕
                </button>
              </div>
              <Suspense fallback={
                <div style={{ height:"280px", borderRadius:"16px", background:"var(--skeleton)", display:"flex", alignItems:"center", justifyContent:"center", gap:"10px" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity:.3}}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
                  <span style={{ fontSize:"13px", color:"var(--muted)", fontWeight:600 }}>Loading map…</span>
                </div>
              }>
                <LocationPickerMap onLocationPick={loc => setLocation(loc)} />
              </Suspense>
            </div>
          )}

          {location && !showMap && (
            <div className="dcf-loc-chip">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span style={{ flex:1, fontSize:"13px", fontWeight:600, color:"#166534", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{location.label}</span>
              <button type="button" onClick={() => setLocation(null)}
                style={{ background:"none", border:"none", cursor:"pointer", color:"var(--muted)", fontSize:"14px" }}>✕</button>
            </div>
          )}
        </div>

        {/* ════════════════════════════════════
            SECTION 4 — Items Needed
        ════════════════════════════════════ */}
        <div className="dcf-section">
          <div className="dcf-section-hdr">
            <span className="dcf-section-num">4</span>
            <div>
              <h3 className="dcf-section-title">{t("form.targetItems")} <span className="dcf-required">*</span></h3>
              <p className="dcf-section-sub">{t("form.itemsHint")}</p>
            </div>
            <button type="button" onClick={addItem} className="dcf-add-row-btn">{t("form.addRow")}</button>
          </div>

          <div className="dcf-items-header">
            <span>{t("form.itemName")}</span><span>{t("form.qty")}</span><span>{t("form.unit")}</span><span />
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
            {items.map((row, idx) => (
              <div key={idx} className="dcf-item-row">
                <input type="text" placeholder={t("form.itemNamePlaceholder")} value={row.name} className="dcf-input"
                  onChange={e => updateItem(idx, "name", e.target.value)} />
                <input type="number" min={1} value={row.quantity} className="dcf-input"
                  onChange={e => updateItem(idx, "quantity", Number(e.target.value))} />
                <input type="text" placeholder="pcs" value={row.unit} className="dcf-input"
                  onChange={e => updateItem(idx, "unit", e.target.value)} />
                <button type="button" onClick={() => removeItem(idx)} disabled={items.length === 1}
                  className="dcf-remove-row">×</button>
              </div>
            ))}
          </div>
        </div>

        {/* ════════════════════════════════════
            SECTION 5 — Certificate
        ════════════════════════════════════ */}
        <div className="dcf-section">
          <div className="dcf-section-hdr">
            <span className="dcf-section-num">5</span>
            <div>
              <h3 className="dcf-section-title">{t("form.verificationDoc")}</h3>
              <p className="dcf-section-sub">{t("form.verificationHint")}</p>
            </div>
            <span className="dcf-optional-badge">{t("form.optional")}</span>
          </div>

          <div onClick={() => certInputRef.current?.click()} className="dcf-cert-zone">
            <span style={{ fontSize:"28px" }}>📎</span>
            <div>
              <p className="dcf-drop-main">{t("form.uploadCert")}</p>
              <p className="dcf-drop-sub">{t("form.uploadFormats")}</p>
            </div>
          </div>
          <input ref={certInputRef} type="file" accept=".pdf,image/*" style={{ display:"none" }}
            onChange={e => { if (e.target.files?.[0]) addCert(e.target.files[0]); e.target.value = ""; }} />

          {certs.length > 0 && (
            <div style={{ display:"flex", flexDirection:"column", gap:"8px", marginTop:"8px" }}>
              {certs.map((cert, i) => (
                <div key={i} className="dcf-cert-row">
                  <span style={{ fontSize:"13px", fontWeight:700 }}>{cert.error ? "Error" : cert.uploading ? "..." : "✓"}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ margin:0, fontSize:"12px", fontWeight:700, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{cert.name}</p>
                    <p style={{ margin:0, fontSize:"10px", color: cert.error?"#ef4444":cert.uploading?"#f59e0b":"#16a34a" }}>
                      {cert.error ? "Upload failed — try again" : cert.uploading ? "Uploading…" : "Uploaded successfully"}
                    </p>
                  </div>
                  <button type="button" onClick={() => setCerts(p => p.filter((_,j)=>j!==i))}
                    style={{ background:"none", border:"none", cursor:"pointer", fontSize:"16px", color:"var(--muted)" }}>✕</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="dcf-error">{error}</div>
        )}

        {/* Submit */}
        <button type="submit" disabled={loading} className="dcf-submit">
          {loading ? <><Spinner white /> Posting Campaign…</> : t("form.postCampaign")}
        </button>

        <p className="dcf-tos">By posting you agree to EcoSwap's community guidelines. Misuse will result in campaign removal.</p>

      </form>

      <style>{`
        @keyframes dc-spin { to { transform:rotate(360deg); } }

        .dcf-root { width:100%; max-width:780px; margin:0 auto; }

        /* Banner */
        .dcf-banner { border-radius:24px; background:linear-gradient(135deg,#052e1a,#166534 55%,#22c55e 100%); padding:32px 36px; margin-bottom:16px; }
        .dcf-badge  { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,.15); border:1px solid rgba(255,255,255,.25); border-radius:100px; padding:4px 12px; font-size:11px; font-weight:700; color:white; }
        .dcf-banner-title { font-size:26px; font-weight:900; color:white; margin:10px 0 4px; line-height:1.15; }
        .dcf-banner-sub   { font-size:14px; color:rgba(255,255,255,.72); margin:0; }

        /* Form card */
        .dcf-form { background:var(--card); border-radius:24px; border:1px solid var(--border); padding:32px 36px; display:flex; flex-direction:column; gap:0; box-shadow:0 2px 16px var(--shadow,rgba(0,0,0,.06)); }

        /* Sections */
        .dcf-section { padding:24px 0; border-bottom:1px solid var(--border); display:flex; flex-direction:column; gap:14px; }
        .dcf-section:last-of-type { border-bottom:none; }
        .dcf-section-hdr { display:flex; align-items:flex-start; gap:12px; }
        .dcf-section-num { width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg,#16a34a,#166534); color:white; font-size:13px; font-weight:900; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .dcf-section-title { font-size:15px; font-weight:800; color:var(--text); margin:0 0 2px; }
        .dcf-section-sub   { font-size:12px; color:var(--muted); margin:0; }
        .dcf-section-count { margin-left:auto; font-size:11px; font-weight:700; color:var(--muted); background:var(--hover); padding:3px 8px; border-radius:100px; flex-shrink:0; }
        .dcf-optional-badge { margin-left:auto; font-size:10px; font-weight:700; color:var(--muted); background:var(--hover); padding:3px 8px; border-radius:100px; border:1px solid var(--border); flex-shrink:0; white-space:nowrap; }

        /* Fields */
        .dcf-field { display:flex; flex-direction:column; gap:6px; }
        .dcf-label-row { display:flex; justify-content:space-between; align-items:baseline; }
        .dcf-label    { font-size:13px; font-weight:700; color:var(--text); }
        .dcf-hint     { font-size:11px; color:var(--muted); }
        .dcf-required { color:#ef4444; }
        .dcf-input {
          width:100%; padding:10px 14px; border-radius:12px;
          border:1.5px solid var(--border); background:var(--hover);
          color:var(--text); font-size:14px; font-family:inherit;
          outline:none; box-sizing:border-box;
          transition:border-color .15s, box-shadow .15s;
        }
        .dcf-input:focus { border-color:var(--brand); box-shadow:0 0 0 3px rgba(22,163,74,.14); }
        .dcf-input::placeholder { color:var(--muted); opacity:1; }
        .dcf-textarea { resize:none; line-height:1.65; }

        /* Two-col layout */
        .dcf-two-col { display:grid; grid-template-columns:1fr 1fr; gap:20px; align-items:start; }

        /* Category chips */
        .dcf-cat-grid { display:flex; flex-wrap:wrap; gap:7px; }
        .dcf-cat-btn  { padding:6px 13px; border-radius:100px; border:1.5px solid var(--border); background:var(--hover); color:var(--muted); font-size:12px; font-weight:600; cursor:pointer; transition:all .15s; font-family:inherit; }
        .dcf-cat-btn:hover  { border-color:var(--brand); color:var(--brand); }
        .dcf-cat-active { border-color:#16a34a !important; background:rgba(22,163,74,.12) !important; color:#15803d !important; font-weight:800 !important; }

        /* Urgency */
        .dcf-urg-btn { display:flex; align-items:center; gap:10px; padding:11px 14px; border-radius:12px; border:1.5px solid var(--border); background:var(--hover); color:var(--text); font-size:13px; font-weight:600; cursor:pointer; width:100%; font-family:inherit; transition:all .15s; }
        .dcf-urg-btn:hover  { border-color:var(--brand); }
        .dcf-urg-active     { border-color:#16a34a !important; background:rgba(22,163,74,.1) !important; color:#15803d !important; font-weight:700 !important; }
        .dcf-urg-dot  { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
        .dcf-urg-check { margin-left:auto; font-size:14px; color:#16a34a; }

        /* Dropzone */
        .dcf-dropzone { border:2px dashed var(--border); border-radius:16px; background:var(--hover); padding:28px 20px; text-align:center; cursor:pointer; transition:border-color .2s, background .2s; }
        .dcf-dropzone:hover { border-color:var(--brand); background:rgba(22,163,74,.06); }
        .dcf-drop-main { font-size:13px; font-weight:700; color:var(--text); margin:0 0 4px; }
        .dcf-drop-sub  { font-size:11px; color:var(--muted); margin:0; }

        /* Image grid */
        .dcf-img-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; }
        .dcf-img-tile { position:relative; border-radius:12px; overflow:hidden; border:2px solid; aspect-ratio:1; background:var(--hover); }
        .dcf-img-overlay { position:absolute; inset:0; background:rgba(0,0,0,.45); display:flex; align-items:center; justify-content:center; }
        .dcf-img-tick    { position:absolute; top:6px; left:6px; width:18px; height:18px; border-radius:50%; background:#16a34a; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:900; color:white; }
        .dcf-img-remove  { position:absolute; top:4px; right:4px; width:20px; height:20px; border-radius:50%; background:rgba(0,0,0,.6); border:none; cursor:pointer; color:white; font-size:11px; display:flex; align-items:center; justify-content:center; }
        .dcf-img-add     { border-radius:12px; border:2px dashed var(--border); aspect-ratio:1; display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; gap:4px; transition:border-color .15s; }
        .dcf-img-add:hover { border-color:var(--brand); }
        .dcf-img-add-lbl { font-size:10px; color:var(--muted); font-weight:700; }
        .dcf-upload-msg  { font-size:11px; font-weight:600; margin:4px 0 0; }

        /* Map */
        .dcf-map-trigger { width:100%; padding:14px; border-radius:14px; border:2px dashed var(--border); background:var(--hover); color:var(--text); font-size:13px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:10px; transition:border-color .15s, background .15s; font-family:inherit; }
        .dcf-map-trigger:hover { border-color:#16a34a; background:rgba(22,163,74,.06); }
        .dcf-loc-chip { display:flex; align-items:center; gap:8px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:9px 12px; }

        /* Items table */
        .dcf-items-header { display:grid; grid-template-columns:1fr 80px 80px 36px; gap:8px; padding:0 4px 4px; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); border-bottom:1px solid var(--border); }
        .dcf-item-row     { display:grid; grid-template-columns:1fr 80px 80px 36px; gap:8px; align-items:center; }
        .dcf-remove-row   { width:32px; height:32px; border-radius:8px; border:1.5px solid var(--border); background:var(--hover); color:var(--muted); font-size:18px; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all .15s; }
        .dcf-remove-row:hover:not(:disabled) { border-color:#fca5a5; color:#dc2626; background:#fff1f2; }
        .dcf-remove-row:disabled { opacity:.3; cursor:not-allowed; }
        .dcf-add-row-btn { margin-left:auto; font-size:12px; font-weight:700; color:var(--brand); border:1.5px solid var(--brand); border-radius:10px; padding:5px 12px; background:rgba(22,163,74,.08); cursor:pointer; flex-shrink:0; font-family:inherit; }

        /* Certificate */
        .dcf-cert-zone { display:flex; align-items:center; gap:14px; border:2px dashed var(--border); border-radius:14px; background:var(--hover); padding:18px 20px; cursor:pointer; transition:border-color .15s; }
        .dcf-cert-zone:hover { border-color:#f59e0b; background:rgba(245,158,11,.05); }
        .dcf-cert-row  { display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:12px; background:var(--hover); border:1px solid var(--border); }

        /* Error + Submit */
        .dcf-error  { background:rgba(220,38,38,.1); border:1px solid rgba(220,38,38,.3); border-radius:12px; padding:12px 16px; font-size:13px; color:#f87171; font-weight:600; margin-top:8px; }
        .dcf-submit { width:100%; padding:14px; border-radius:14px; border:none; background:linear-gradient(135deg,#16a34a,#166534); color:white; font-size:15px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; font-family:inherit; box-shadow:0 4px 16px rgba(22,163,74,.3); transition:opacity .15s; margin-top:8px; }
        .dcf-submit:hover:not(:disabled) { opacity:.9; }
        .dcf-submit:disabled { opacity:.65; cursor:not-allowed; }
        .dcf-tos { text-align:center; font-size:11px; color:var(--muted); margin-top:8px; }

        /* Responsive */
        @media (max-width:760px) {
          .dcf-form   { padding:22px 18px; }
          .dcf-banner { padding:24px 18px; }
          .dcf-two-col { grid-template-columns:1fr; }
          .dcf-img-grid { grid-template-columns:repeat(3,1fr); }
        }
        @media (max-width:480px) {
          .dcf-form     { padding:16px 12px; }
          .dcf-banner   { padding:20px 16px; }
          .dcf-banner-title { font-size:20px; }
          .dcf-img-grid { grid-template-columns:repeat(2,1fr); }
          .dcf-items-header { grid-template-columns:1fr 64px 64px 32px; }
          .dcf-item-row     { grid-template-columns:1fr 64px 64px 32px; }
        }
      `}</style>
    </div>
  );
}