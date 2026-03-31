"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const Spinner = () => (
  <svg style={{ width:"16px", height:"16px", animation:"spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
    <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path style={{ opacity:.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
  </svg>
);

const inp: React.CSSProperties = {
  width:"100%", padding:"11px 14px", borderRadius:"12px", fontSize:"14px",
  outline:"none", boxSizing:"border-box", background:"var(--input-bg,#f8fafc)",
  color:"var(--text)", border:"1.5px solid var(--input-border,#e2e8f0)",
  fontFamily:"inherit", transition:"border-color .15s, box-shadow .15s",
};
const focus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.currentTarget.style.borderColor = "#16a34a";
  e.currentTarget.style.boxShadow   = "0 0 0 3px rgba(22,163,74,.12)";
};
const blur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.currentTarget.style.borderColor = "var(--input-border,#e2e8f0)";
  e.currentTarget.style.boxShadow   = "none";
};

const CATEGORIES = ["General","Clothes","Food","Electronics","Books","Furniture","Toys","Medical","Stationery","Sports","Other"];

export default function CharityRegisterPage() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error,  setError]  = useState("");
  const [step,   setStep]   = useState<1 | 2>(1);

  const [form, setForm] = useState({
    charity_name: "",
    email:        "",
    password:     "",
    confirmPass:  "",
    description:  "",
    category:     "General",
    location:     "",
    phone:        "",
  });

  const [showPass, setShowPass] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPass) { setError("Passwords do not match."); return; }
    if (form.password.length < 8) { setError("Password must be at least 8 characters."); return; }

    start(async () => {
      try {
        const res  = await fetch("/api/charity/register", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            charity_name: form.charity_name.trim(),
            email:        form.email.trim(),
            password:     form.password,
            description:  form.description.trim(),
            category:     form.category,
            location:     form.location.trim(),
            phone:        form.phone.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) { setError(data.error ?? "Registration failed. Please try again."); return; }
        router.push("/charity/pending");
      } catch {
        setError("Network error. Please check your connection.");
      }
    });
  };

  const Label = ({ text, required }: { text: string; required?: boolean }) => (
    <label style={{ fontSize:"11px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px", letterSpacing:".4px" }}>
      {text.toUpperCase()}{required && <span style={{ color:"#ef4444" }}> *</span>}
    </label>
  );

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"24px 16px" }}>
      <div style={{ width:"100%", maxWidth:"960px", display:"grid", gridTemplateColumns:"1fr 1fr", borderRadius:"28px", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,.14)", border:"1px solid var(--border)" }} className="cr-grid">

        {/* ── Left panel ── */}
        <div style={{ background:"linear-gradient(160deg,#052e1a 0%,#14532d 40%,#166534 80%,#16a34a 100%)", padding:"52px 44px", display:"flex", flexDirection:"column", justifyContent:"space-between", position:"relative", overflow:"hidden" }} className="cr-panel">
          <div style={{ position:"absolute", top:"-80px", right:"-80px", width:"280px", height:"280px", borderRadius:"50%", background:"rgba(255,255,255,.04)" }}/>
          <div style={{ position:"absolute", bottom:"-50px", left:"-50px", width:"200px", height:"200px", borderRadius:"50%", background:"rgba(255,255,255,.04)" }}/>
          <div style={{ position:"relative", zIndex:1 }}>
            <Link href="/" style={{ textDecoration:"none", display:"flex", alignItems:"center", gap:"10px", marginBottom:"48px" }}>
              <div style={{ width:"38px", height:"38px", borderRadius:"12px", background:"rgba(255,255,255,.2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 8C8 10 5.9 16.17 3.82 19.36"/><path d="M21 3L3 21"/><path d="M17 8C17 8 17.5 3 12 3s-5 5-5 5v1"/>
                </svg>
              </div>
              <span style={{ fontSize:"20px", fontWeight:900, color:"white", letterSpacing:"-0.5px" }}>EcoSwap</span>
            </Link>

            <div style={{ display:"inline-flex", alignItems:"center", gap:"6px", padding:"5px 12px", borderRadius:"100px", background:"rgba(134,239,172,.2)", border:"1px solid rgba(134,239,172,.3)", marginBottom:"20px" }}>
              <span style={{ fontSize:"11px", fontWeight:800, color:"#86efac", letterSpacing:".5px" }}>FOR ORGANISATIONS</span>
            </div>

            <h2 style={{ fontSize:"28px", fontWeight:900, color:"white", lineHeight:1.2, margin:"0 0 14px" }}>
              Register your<br/><span style={{ color:"#86efac" }}>charity account.</span>
            </h2>
            <p style={{ fontSize:"14px", color:"rgba(255,255,255,.7)", lineHeight:1.7, margin:"0 0 36px" }}>
              Create donation campaigns, connect with donors, and track your impact — all in one place.
            </p>

            <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
              {[
                { icon:"🏢", text:"Register your charity organisation" },
                { icon:"⏳", text:"Admin reviews and approves your account" },
                { icon:"📢", text:"Post donation campaigns to the community" },
                { icon:"💬", text:"Receive messages & donations from users" },
              ].map(s => (
                <div key={s.text} style={{ display:"flex", alignItems:"center", gap:"12px" }}>
                  <div style={{ width:"32px", height:"32px", borderRadius:"10px", background:"rgba(255,255,255,.15)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"15px", flexShrink:0 }}>{s.icon}</div>
                  <span style={{ fontSize:"13px", color:"rgba(255,255,255,.85)", fontWeight:600 }}>{s.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position:"relative", zIndex:1, padding:"16px", background:"rgba(255,255,255,.1)", borderRadius:"16px", border:"1px solid rgba(255,255,255,.2)" }}>
            <p style={{ fontSize:"12px", color:"rgba(255,255,255,.75)", margin:"0 0 6px", fontWeight:700 }}>📋 Approval Process</p>
            <p style={{ fontSize:"12px", color:"rgba(255,255,255,.65)", margin:0, lineHeight:1.6 }}>
              Our team reviews all charity registrations within 24–48 hours. You&apos;ll be able to access your dashboard once approved.
            </p>
          </div>
        </div>

        {/* ── Right form ── */}
        <div style={{ background:"var(--card)", padding:"48px 44px", display:"flex", flexDirection:"column", justifyContent:"center", overflowY:"auto" }}>
          <div style={{ marginBottom:"24px" }}>
            <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 6px" }}>Register your charity</h1>
            <p style={{ fontSize:"13px", color:"var(--muted)", margin:0 }}>Fill in your organisation details. Admin approval required.</p>
          </div>

          {error && (
            <div style={{ marginBottom:"16px", padding:"11px 14px", borderRadius:"12px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
            {/* Charity Name */}
            <div>
              <Label text="Charity / Organisation Name" required/>
              <input style={inp} placeholder="e.g. Green Earth Foundation" required
                value={form.charity_name} onChange={set("charity_name")} onFocus={focus} onBlur={blur}/>
            </div>

            {/* Email + Location */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
              <div>
                <Label text="Email Address" required/>
                <input style={inp} type="email" placeholder="contact@charity.org" required
                  value={form.email} onChange={set("email")} onFocus={focus} onBlur={blur}/>
              </div>
              <div>
                <Label text="City / Location"/>
                <input style={inp} placeholder="Pune, Maharashtra" value={form.location} onChange={set("location")} onFocus={focus} onBlur={blur}/>
              </div>
            </div>

            {/* Password */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" }}>
              <div>
                <Label text="Password" required/>
                <div style={{ position:"relative" }}>
                  <input style={{ ...inp, paddingRight:"42px" }} type={showPass ? "text" : "password"} placeholder="Min. 8 characters" required
                    value={form.password} onChange={set("password")} onFocus={focus} onBlur={blur}/>
                  <button type="button" onClick={() => setShowPass(p => !p)} tabIndex={-1}
                    style={{ position:"absolute", right:"12px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", padding:0, lineHeight:1, display:"flex" }}>
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      {showPass
                        ? <><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></>
                        : <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                      }
                    </svg>
                  </button>
                </div>
              </div>
              <div>
                <Label text="Confirm Password" required/>
                <input style={inp} type="password" placeholder="Re-enter password" required
                  value={form.confirmPass} onChange={set("confirmPass")} onFocus={focus} onBlur={blur}/>
              </div>
            </div>

            {/* Category */}
            <div>
              <Label text="Primary Category"/>
              <select style={{ ...inp, cursor:"pointer" }} value={form.category} onChange={set("category")} onFocus={focus} onBlur={blur}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Description */}
            <div>
              <Label text="About Your Organisation"/>
              <textarea style={{ ...inp, resize:"none", minHeight:"80px" } as React.CSSProperties}
                placeholder="Briefly describe your charity's mission and work…"
                value={form.description} onChange={set("description")} onFocus={focus} onBlur={blur}/>
            </div>

            {/* Submit */}
            <button type="submit" disabled={pending}
              style={{ width:"100%", padding:"13px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:pending?"not-allowed":"pointer", opacity:pending?0.75:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.3)", transition:"opacity .2s" }}>
              {pending ? <><Spinner/> Submitting…</> : "Submit for Approval →"}
            </button>

            <p style={{ textAlign:"center", fontSize:"12px", color:"var(--muted)", margin:0 }}>
              Already registered?{" "}
              <Link href="/login" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Sign in →</Link>
              {" · "}
              <Link href="/signup" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Personal account</Link>
            </p>
          </form>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html:`
        @keyframes spin { to { transform:rotate(360deg) } }
        @media (max-width:768px) {
          .cr-panel { display:none !important; }
          .cr-grid  { grid-template-columns:1fr !important; }
        }
      `}}/>
    </div>
  );
}
