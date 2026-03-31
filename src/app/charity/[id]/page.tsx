"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar/Navbar";
import AvatarImage from "@/components/AvatarImage";
import AvatarCropModal from "@/components/AvatarCropModal";
import MessageButton from "@/components/MessageButton";
import DonationCampaignCard from "@/components/donations/DonationCampaignCard";
import { createClient } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";

const _sb = createClient();
const URGENCY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

function joinedMonth(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function StarRating({ value, onChange, size = 22 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: "flex", gap: "2px" }}>
      {[1,2,3,4,5].map(i => (
        <button key={i} type="button"
          onClick={() => onChange?.(i)}
          onMouseEnter={() => onChange && setHover(i)}
          onMouseLeave={() => onChange && setHover(0)}
          style={{ background: "none", border: "none", cursor: onChange ? "pointer" : "default", padding: "1px", lineHeight: 1 }}>
          <svg width={size} height={size} viewBox="0 0 24 24"
            fill={(hover || value) >= i ? "#f59e0b" : "none"}
            stroke="#f59e0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function CharityProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user: ctxUser, authState } = useUserContext();

  const [charityUser,  setCharityUser]  = useState<any>(null);
  const [campaigns,    setCampaigns]    = useState<any[]>([]);
  const [reviews,      setReviews]      = useState<any[]>([]);
  const [avgRating,    setAvgRating]    = useState(0);
  const [reviewCount,  setReviewCount]  = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [notFound,     setNotFound]     = useState(false);

  // Edit mode
  const [editing,       setEditing]     = useState(false);
  const [editName,      setEditName]    = useState("");
  const [editBio,       setEditBio]     = useState("");
  const [editLocation,  setEditLoc]     = useState("");
  const [editSaving,    setEditSaving]  = useState(false);
  const [editError,     setEditError]   = useState("");

  // Avatar
  const [fileToEdit,    setFileToEdit]  = useState<File | null>(null);
  const [showCrop,      setShowCrop]    = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Review form
  const [myRating,      setMyRating]    = useState(0);
  const [myComment,     setMyComment]   = useState("");
  const [revSaving,     setRevSaving]   = useState(false);
  const [revError,      setRevError]    = useState("");
  const [revDone,       setRevDone]     = useState(false);
  const [alreadyRev,    setAlreadyRev]  = useState(false);

  const initDone = useRef(false);

  useEffect(() => {
    if (!id || initDone.current) return;
    initDone.current = true;
    const load = async () => {
      try {
        const { data: u } = await _sb.from("users").select("id,full_name,username,avatar_url,bio,location,is_verified,created_at,role").eq("id", id).single();
        if (!u || u.role !== "charity") { setNotFound(true); return; }
        setCharityUser(u);
        setEditName(u.full_name ?? "");
        setEditBio(u.bio ?? "");
        setEditLoc(u.location ?? "");

        const { data: camps } = await _sb.from("donation_campaigns").select("id,title,description,category,urgency,status,location,image_url,images,items,created_at").eq("owner_id", id).order("created_at", { ascending: false });
        setCampaigns(camps ?? []);

        const revRes = await fetch(`/api/charity/reviews?charityId=${id}`);
        if (revRes.ok) {
          const revData = await revRes.json();
          setReviews(revData.reviews ?? []);
          setAvgRating(revData.avgRating ?? 0);
          setReviewCount(revData.total ?? 0);
        }
      } catch { setNotFound(true); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!ctxUser?.id || !id || reviews.length === 0) return;
    setAlreadyRev(reviews.some((r: any) => r.reviewer_id === ctxUser.id));
  }, [reviews, ctxUser?.id, id]);

  const isOwn = ctxUser?.id === id;

  const handleSave = async () => {
    setEditSaving(true); setEditError("");
    const res = await fetch("/api/charity/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ full_name: editName, bio: editBio, location: editLocation }) });
    const data = await res.json();
    if (!res.ok) { setEditError(data.error ?? "Failed"); setEditSaving(false); return; }
    setCharityUser((p: any) => ({ ...p, full_name: editName, bio: editBio, location: editLocation }));
    setEditing(false); setEditSaving(false);
  };

  const handleAvatarSave = async (blob: Blob) => {
    const form = new FormData();
    form.append("file", blob, "avatar.jpg");
    const res = await fetch("/api/users/avatar", { method: "POST", body: form });
    const data = await res.json();
    if (res.ok && data.avatar_url) setCharityUser((p: any) => ({ ...p, avatar_url: data.avatar_url }));
    setShowCrop(false); setFileToEdit(null);
  };

  const handleReview = async () => {
    if (!ctxUser) { router.push("/login"); return; }
    if (!myRating) { setRevError("Please select a rating."); return; }
    setRevSaving(true); setRevError("");
    const res = await fetch("/api/charity/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ charityId: id, rating: myRating, comment: myComment }) });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 409) setAlreadyRev(true);
      setRevError(data.error ?? "Failed"); setRevSaving(false); return;
    }
    setRevDone(true);
    const revRes = await fetch(`/api/charity/reviews?charityId=${id}`);
    if (revRes.ok) { const d = await revRes.json(); setReviews(d.reviews ?? []); setAvgRating(d.avgRating ?? 0); setReviewCount(d.total ?? 0); }
    setRevSaving(false);
  };

  if (loading) return <EcoSwapLoading/>;
  if (notFound) return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar/>
      <div style={{ maxWidth: "500px", margin: "100px auto", textAlign: "center", padding: "0 20px" }}>
        <p style={{ fontSize: "18px", fontWeight: 800, color: "var(--text)", margin: "0 0 12px" }}>Organisation not found</p>
        <Link href="/donations" style={{ color: "var(--brand)", fontWeight: 700, textDecoration: "none" }}>← Browse campaigns</Link>
      </div>
    </div>
  );

  const name     = (editing ? editName : charityUser?.full_name) ?? "Charity";
  const joined   = charityUser?.created_at ? joinedMonth(charityUser.created_at) : "";
  const active   = campaigns.filter(c => c.status === "active").sort((a, b) => (URGENCY_RANK[a.urgency] ?? 2) - (URGENCY_RANK[b.urgency] ?? 2));
  const fulfilled = campaigns.filter(c => c.status === "fulfilled");

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <Navbar/>

      {showCrop && fileToEdit && (
        <AvatarCropModal file={fileToEdit} onSave={handleAvatarSave} onCancel={() => { setShowCrop(false); setFileToEdit(null); }}/>
      )}
      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: "none" }}
        onChange={e => { const f = e.target.files?.[0]; if (f) { setFileToEdit(f); setShowCrop(true); } e.target.value = ""; }}/>

      {/* ── Slim green banner ── */}
      <div style={{ height: "120px", background: "linear-gradient(135deg,#052e1a,#14532d,#16a34a)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 80% 50%, rgba(255,255,255,.06) 0%, transparent 60%)" }}/>
        {/* Verified badge in banner */}
        <div style={{ position: "absolute", bottom: "14px", right: "24px", display: "inline-flex", alignItems: "center", gap: "5px", padding: "4px 12px", borderRadius: "100px", background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)" }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
          <span style={{ fontSize: "10px", fontWeight: 800, color: "white", letterSpacing: ".5px" }}>VERIFIED CHARITY</span>
        </div>
      </div>

      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "0 20px 60px" }}>

        {/* ── Profile header card ── */}
        <div style={{ background: "var(--card)", borderRadius: "20px", border: "1px solid var(--border)", padding: "24px", marginTop: "-40px", marginBottom: "20px", boxShadow: "0 4px 24px rgba(0,0,0,.08)", position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>

            {/* Avatar */}
            <div style={{ position: "relative", flexShrink: 0 }}>
              <AvatarImage src={charityUser?.avatar_url} name={name} size={90}/>
              {/* Edit pencil — only visible in edit mode */}
              {isOwn && editing && (
                <button onClick={() => fileInputRef.current?.click()}
                  style={{ position: "absolute", bottom: 0, right: 0, width: "28px", height: "28px", borderRadius: "50%", background: "#16a34a", border: "2.5px solid var(--card)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
                </button>
              )}
            </div>

            {/* Name + meta */}
            <div style={{ flex: 1, minWidth: "200px" }}>
              {editing ? (
                <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Organisation name"
                  style={{ fontSize: "20px", fontWeight: 900, color: "var(--text)", background: "var(--input-bg)", border: "2px solid #16a34a", borderRadius: "10px", padding: "6px 12px", outline: "none", width: "100%", boxSizing: "border-box", marginBottom: "8px" }}/>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "4px" }}>
                  <h1 style={{ fontSize: "22px", fontWeight: 900, color: "var(--text)", margin: 0 }}>{name}</h1>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "3px 10px", borderRadius: "100px", background: "#eff6ff", border: "1px solid #bfdbfe", fontSize: "11px", fontWeight: 800, color: "#1d4ed8" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="#1d4ed8"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                    Verified Org
                  </span>
                  {avgRating > 0 && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "13px", fontWeight: 700, color: "#b45309" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      {avgRating.toFixed(1)}
                      <span style={{ color: "var(--muted)", fontWeight: 500 }}>({reviewCount})</span>
                    </span>
                  )}
                </div>
              )}
              <p style={{ fontSize: "13px", color: "var(--muted)", margin: 0 }}>
                {joined && `Since ${joined}`}
                {charityUser?.location && ` · 📍 ${charityUser.location}`}
              </p>
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: "8px", flexShrink: 0, alignItems: "flex-start", flexWrap: "wrap" }}>
              {isOwn ? (
                editing ? (
                  <>
                    <button onClick={() => { setEditing(false); setEditError(""); }}
                      style={{ padding: "9px 16px", borderRadius: "12px", border: "1.5px solid var(--border)", background: "var(--hover)", color: "var(--text)", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>
                      Cancel
                    </button>
                    <button onClick={handleSave} disabled={editSaving}
                      style={{ padding: "9px 20px", borderRadius: "12px", background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: "13px", fontWeight: 800, cursor: editSaving ? "not-allowed" : "pointer", border: "none", opacity: editSaving ? 0.75 : 1 }}>
                      {editSaving ? "Saving…" : "Save Changes"}
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => setEditing(true)}
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "9px 16px", borderRadius: "12px", border: "1.5px solid var(--border)", background: "var(--hover)", color: "var(--text)", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
                      Edit Profile
                    </button>
                    <Link href="/charity/dashboard"
                      style={{ display: "inline-flex", alignItems: "center", gap: "7px", padding: "9px 18px", borderRadius: "12px", background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: "13px", fontWeight: 800, textDecoration: "none", boxShadow: "0 3px 12px rgba(22,163,74,.3)" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                      My Dashboard
                    </Link>
                  </>
                )
              ) : (
                <MessageButton targetUserId={id} targetName={name} variant="primary" label={`Contact ${name.split(" ")[0]}`}/>
              )}
            </div>
          </div>

          {editError && <p style={{ fontSize: "12px", color: "#dc2626", fontWeight: 600, margin: "12px 0 0" }}>{editError}</p>}

          {/* Edit fields */}
          {editing && (
            <div style={{ marginTop: "20px", paddingTop: "20px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--muted)", display: "block", marginBottom: "6px", letterSpacing: ".4px", textTransform: "uppercase" }}>About Your Organisation</label>
                <textarea value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Describe your charity's mission and work…" rows={3}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid var(--input-border)", background: "var(--input-bg)", color: "var(--text)", fontSize: "13px", resize: "vertical", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}/>
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--muted)", display: "block", marginBottom: "6px", letterSpacing: ".4px", textTransform: "uppercase" }}>City / Location</label>
                <input value={editLocation} onChange={e => setEditLoc(e.target.value)} placeholder="Pune, Maharashtra"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", border: "1.5px solid var(--input-border)", background: "var(--input-bg)", color: "var(--text)", fontSize: "13px", outline: "none", boxSizing: "border-box" }}/>
              </div>
            </div>
          )}

          {/* Bio (view mode) */}
          {!editing && charityUser?.bio && (
            <p style={{ fontSize: "14px", color: "var(--text)", lineHeight: 1.7, margin: "16px 0 0", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>{charityUser.bio}</p>
          )}
        </div>

        {/* ── Stats row ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "12px", marginBottom: "24px" }} className="cp-stats">
          {[
            { label: "Active", value: active.length, color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
            { label: "Fulfilled", value: fulfilled.length, color: "#1d4ed8", bg: "#eff6ff", border: "#bfdbfe" },
            { label: "Total", value: campaigns.length, color: "var(--text)", bg: "var(--card)", border: "var(--border)" },
            { label: "Avg Rating", value: avgRating > 0 ? `${avgRating.toFixed(1)} ★` : "—", color: "#b45309", bg: "#fffbeb", border: "#fde68a" },
          ].map(s => (
            <div key={s.label} style={{ padding: "16px 12px", background: s.bg, borderRadius: "16px", border: `1px solid ${s.border}`, textAlign: "center" }}>
              <p style={{ fontSize: "24px", fontWeight: 900, color: s.color, margin: "0 0 4px" }}>{s.value}</p>
              <p style={{ fontSize: "10px", color: "var(--muted)", fontWeight: 700, margin: 0, textTransform: "uppercase", letterSpacing: ".4px" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── Active campaigns ── */}
        <section style={{ marginBottom: "36px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: 900, color: "var(--text)", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              Active Campaigns
              {active.length > 0 && <span style={{ fontSize: "12px", fontWeight: 700, padding: "2px 9px", borderRadius: "100px", background: "#f0fdf4", color: "#16a34a" }}>{active.length}</span>}
            </h2>
            <Link href="/donations" style={{ fontSize: "12px", color: "var(--brand)", fontWeight: 700, textDecoration: "none" }}>All campaigns →</Link>
          </div>
          {active.length === 0
            ? <div style={{ padding: "40px 24px", background: "var(--card)", borderRadius: "16px", border: "1px dashed var(--border)", textAlign: "center" }}>
                <p style={{ fontSize: "14px", color: "var(--muted)", margin: 0 }}>No active campaigns right now.</p>
              </div>
            : <div className="cp-grid">{active.map(c => <DonationCampaignCard key={c.id} campaign={c}/>)}</div>
          }
        </section>

        {fulfilled.length > 0 && (
          <section style={{ marginBottom: "36px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: 800, color: "var(--muted)", margin: "0 0 14px" }}>Fulfilled Campaigns</h2>
            <div className="cp-grid" style={{ opacity: .6 }}>{fulfilled.map(c => <DonationCampaignCard key={c.id} campaign={c}/>)}</div>
          </section>
        )}

        {/* ── Reviews ── */}
        <section>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "18px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: 900, color: "var(--text)", margin: 0 }}>Community Reviews</h2>
            {reviewCount > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <StarRating value={Math.round(avgRating)} size={14}/>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text)" }}>{avgRating.toFixed(1)}</span>
                <span style={{ fontSize: "12px", color: "var(--muted)" }}>({reviewCount})</span>
              </div>
            )}
          </div>

          {/* Leave a review */}
          {!isOwn && authState === "in" && !alreadyRev && !revDone && (
            <div style={{ background: "var(--card)", borderRadius: "18px", border: "1px solid var(--border)", padding: "20px", marginBottom: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 800, color: "var(--text)", margin: "0 0 12px" }}>Leave a Review</h3>
              <StarRating value={myRating} onChange={setMyRating} size={28}/>
              <textarea value={myComment} onChange={e => setMyComment(e.target.value)} placeholder="Share your experience (optional)…" rows={2}
                style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: "1.5px solid var(--input-border)", background: "var(--input-bg)", color: "var(--text)", fontSize: "13px", resize: "none", outline: "none", fontFamily: "inherit", boxSizing: "border-box", marginTop: "12px", marginBottom: "10px" }}/>
              {revError && <p style={{ fontSize: "12px", color: "#dc2626", fontWeight: 600, margin: "0 0 8px" }}>{revError}</p>}
              <button onClick={handleReview} disabled={revSaving || !myRating}
                style={{ padding: "10px 22px", borderRadius: "12px", background: "linear-gradient(135deg,#16a34a,#166534)", color: "white", fontSize: "13px", fontWeight: 800, border: "none", cursor: revSaving || !myRating ? "not-allowed" : "pointer", opacity: revSaving || !myRating ? 0.65 : 1 }}>
                {revSaving ? "Submitting…" : "Submit Review"}
              </button>
            </div>
          )}

          {revDone && <div style={{ padding: "12px 16px", borderRadius: "12px", background: "#f0fdf4", border: "1px solid #bbf7d0", fontSize: "13px", color: "#15803d", fontWeight: 600, marginBottom: "14px" }}>✓ Thank you for your review!</div>}
          {alreadyRev && !revDone && !isOwn && <div style={{ padding: "10px 14px", borderRadius: "10px", background: "var(--hover)", border: "1px solid var(--border)", fontSize: "13px", color: "var(--muted)", fontWeight: 600, marginBottom: "14px" }}>You have already reviewed this organisation.</div>}
          {!isOwn && authState === "out" && <div style={{ padding: "12px 16px", borderRadius: "12px", background: "var(--card)", border: "1px solid var(--border)", textAlign: "center", marginBottom: "14px" }}><Link href="/login" style={{ color: "var(--brand)", fontWeight: 700, fontSize: "13px", textDecoration: "none" }}>Sign in to leave a review →</Link></div>}

          {reviews.length === 0
            ? <div style={{ padding: "32px", background: "var(--card)", borderRadius: "16px", border: "1px dashed var(--border)", textAlign: "center" }}>
                <p style={{ fontSize: "14px", color: "var(--muted)", margin: 0 }}>No reviews yet. Be the first!</p>
              </div>
            : <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {reviews.map((r: any) => (
                  <div key={r.id} style={{ background: "var(--card)", borderRadius: "14px", border: "1px solid var(--border)", padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                      <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg,#16a34a,#166534)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 900, color: "white", flexShrink: 0 }}>
                        {(r.reviewer?.full_name ?? r.reviewer?.username ?? "A")[0].toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: "13px", fontWeight: 800, color: "var(--text)", margin: 0 }}>{r.reviewer?.full_name ?? r.reviewer?.username ?? "Anonymous"}</p>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <StarRating value={r.rating} size={12}/>
                          <span style={{ fontSize: "11px", color: "var(--muted)" }}>{new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                        </div>
                      </div>
                    </div>
                    {r.comment && <p style={{ fontSize: "13px", color: "var(--text)", lineHeight: 1.6, margin: 0 }}>{r.comment}</p>}
                  </div>
                ))}
              </div>
          }
        </section>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .cp-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
        @media(max-width:760px){ .cp-grid{grid-template-columns:repeat(2,1fr);} }
        @media(max-width:480px){ .cp-grid{grid-template-columns:1fr;} }
        @media(max-width:640px){ .cp-stats{grid-template-columns:repeat(2,1fr)!important;} }
      `}}/>
    </div>
  );
}
