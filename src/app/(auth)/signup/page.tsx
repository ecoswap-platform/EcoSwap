"use client";

import { useState, useTransition, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import SignUp, { signInWithGoogle } from "@/utils/actions/action";
import { FormState } from "@/lib/definations/defination";

/* ─── SVG Icons ─────────────────────────────────────────── */
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 19.7-8 19.7-20 0-1.3-.1-2.7-.1-4z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 16 19 12 24 12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.5 35.5 26.9 36 24 36c-5.2 0-9.7-3-11.3-7.3l-6.5 5C9.5 39.6 16.3 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.6l6.2 5.2C41 35.2 44 30 44 24c0-1.3-.1-2.7-.4-4z"/>
  </svg>
);

const Spinner = ({ color = "currentColor" }: { color?: string }) => (
  <svg style={{ width:"16px", height:"16px", animation:"spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
    <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke={color} strokeWidth="4"/>
    <path style={{ opacity:.75 }} fill={color} d="M4 12a8 8 0 018-8v8z"/>
  </svg>
);

const EyeOpen = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
  </svg>
);

const EyeClosed = () => (
  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
  </svg>
);

const CATEGORIES = ["General","Clothes","Food","Electronics","Books","Furniture","Toys","Medical","Stationery","Sports","Other"];

/* ─── Style helpers ─────────────────────────────────────── */
const inp = (hasErr?: boolean): React.CSSProperties => ({
  width:"100%", padding:"11px 14px", borderRadius:"12px", fontSize:"14px",
  outline:"none", boxSizing:"border-box",
  background:"var(--input-bg)", color:"var(--text)",
  border:`1.5px solid ${hasErr ? "#fca5a5" : "var(--input-border)"}`,
  fontFamily:"inherit", transition:"border-color .15s, box-shadow .15s",
});
const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  e.currentTarget.style.borderColor = "#16a34a";
  e.currentTarget.style.boxShadow   = "0 0 0 3px rgba(22,163,74,.12)";
};
const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>, hasErr?: boolean) => {
  e.currentTarget.style.borderColor = hasErr ? "#fca5a5" : "var(--input-border)";
  e.currentTarget.style.boxShadow   = "none";
};
const Lbl = ({ text, req }: { text: string; req?: boolean }) => (
  <label style={{ fontSize:"11px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px", letterSpacing:".4px" }}>
    {text.toUpperCase()}{req && <span style={{ color:"#ef4444" }}> *</span>}
  </label>
);

const strengthColors = ["","#ef4444","#f59e0b","#3b82f6","#16a34a"];
const strengthLabels = ["","Weak","Fair","Good","Strong"];
const strengthOf = (pw: string) =>
  pw.length === 0 ? 0 : pw.length < 6 ? 1 : pw.length < 10 ? 2 :
  /[A-Z]/.test(pw) && /[0-9]/.test(pw) ? 4 : 3;

/* ─── Component ─────────────────────────────────────────── */
function SignupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Auto-select charity tab if URL has ?tab=charity (linked from login page)
  const defaultTab = searchParams.get("tab") === "charity" ? "charity" : "user";
  const [accountType, setAccountType] = useState<"user"|"charity">(defaultTab);

  /* Regular user state */
  const [userState,   setUserState]   = useState<FormState>({ errors: {} });
  const [userPending, startUser]      = useTransition();
  const [showPassU,   setShowPassU]   = useState(false);
  const [passwordU,   setPasswordU]   = useState("");

  const handleUserSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startUser(async () => {
      const result = await SignUp(userState, data);
      if (result) setUserState(result);
    });
  };

  /* Charity state */
  const [charityForm, setCharityForm] = useState({
    charity_name:"", email:"", password:"", confirmPass:"",
    description:"", category:"General", location:"",
  });
  const [charityError,   setCharityError]   = useState("");
  const [charityPending, startCharity]      = useTransition();
  const [showPassC,      setShowPassC]      = useState(false);

  const setC = (k: keyof typeof charityForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setCharityForm(p => ({ ...p, [k]: e.target.value }));

  const handleCharitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCharityError("");
    if (charityForm.password !== charityForm.confirmPass) { setCharityError("Passwords do not match."); return; }
    if (charityForm.password.length < 8) { setCharityError("Password must be at least 8 characters."); return; }
    startCharity(async () => {
      try {
        const res  = await fetch("/api/charity/register", {
          method:"POST", headers:{ "Content-Type":"application/json" },
          body: JSON.stringify({
            charity_name: charityForm.charity_name.trim(),
            email:        charityForm.email.trim(),
            password:     charityForm.password,
            description:  charityForm.description.trim(),
            category:     charityForm.category,
            location:     charityForm.location.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) { setCharityError(data.error ?? "Registration failed. Please try again."); return; }
        router.push("/charity/pending");
      } catch { setCharityError("Network error. Please check your connection."); }
    });
  };

  /* Google */
  const [googlePending, startGoogle] = useTransition();
  const handleGoogle = () => startGoogle(async () => { await signInWithGoogle(); });

  const isCharity = accountType === "charity";

  /* ── Left panel content ── */
  const leftUser = {
    heading: (<>Start swapping<br/><span style={{ color:"#86efac" }}>make an impact.</span></>),
    sub: "Join the movement. Turn your unused items into someone else\u2019s treasure.",
    steps: [
      { icon:"1", text:"Create your free account" },
      { icon:"2", text:"List items you want to swap" },
      { icon:"3", text:"Connect with local swappers" },
    ],
    foot: {
      quote: "\u201cI\u2019ve swapped 12 items this month alone. Amazing community!\u201d",
      name:  "Priya S. \u00b7 Pune",
    },
  };
  const leftCharity = {
    heading: (<>Register your<br/><span style={{ color:"#86efac" }}>charity account.</span></>),
    sub: "Create donation campaigns, connect with donors, and track your impact \u2014 all in one place.",
    steps: [
      { icon:"\uD83C\uDFE2", text:"Register your charity organisation" },
      { icon:"\u23F3", text:"Admin reviews and approves your account" },
      { icon:"\uD83D\uDCE2", text:"Post donation campaigns to the community" },
      { icon:"\uD83D\uDCAC", text:"Receive messages & donations from users" },
    ],
    foot: {
      title: "\uD83D\uDCCB Approval Process",
      body:  "Our team reviews all registrations within 24\u201348 hours. You\u2019ll access your dashboard once approved.",
    },
  };

  const panelContent = isCharity ? leftCharity : leftUser;

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:"940px", display:"grid", gridTemplateColumns:"1fr 1fr", borderRadius:"28px", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,.14)", border:"1px solid var(--border)" }} className="su-grid">

        {/* ── Left panel ── */}
        <div className="su-panel" style={{ background:"linear-gradient(160deg,#052e1a 0%,#14532d 40%,#16a34a 75%,#22c55e 100%)", padding:"52px 44px", display:"flex", flexDirection:"column", justifyContent:"space-between", position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute", top:"-80px", right:"-80px", width:"280px", height:"280px", borderRadius:"50%", background:"rgba(255,255,255,.05)" }}/>
          <div style={{ position:"absolute", bottom:"-50px", left:"-50px", width:"200px", height:"200px", borderRadius:"50%", background:"rgba(255,255,255,.05)" }}/>

          <div style={{ position:"relative", zIndex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"40px" }}>
              <div style={{ width:"38px", height:"38px", borderRadius:"12px", background:"rgba(255,255,255,.2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 8C8 10 5.9 16.17 3.82 19.36"/><path d="M21 3L3 21"/><path d="M17 8C17 8 17.5 3 12 3s-5 5-5 5v1"/>
                </svg>
              </div>
              <span style={{ fontSize:"20px", fontWeight:900, color:"white", letterSpacing:"-0.5px" }}>ecoswap</span>
            </div>

            {isCharity && (
              <div style={{ display:"inline-flex", alignItems:"center", padding:"4px 12px", borderRadius:"100px", background:"rgba(134,239,172,.2)", border:"1px solid rgba(134,239,172,.3)", marginBottom:"16px" }}>
                <span style={{ fontSize:"11px", fontWeight:800, color:"#86efac", letterSpacing:".5px" }}>FOR ORGANISATIONS</span>
              </div>
            )}

            <h2 style={{ fontSize:"28px", fontWeight:900, color:"white", lineHeight:1.2, margin:"0 0 14px" }}>
              {panelContent.heading}
            </h2>
            <p style={{ fontSize:"14px", color:"rgba(255,255,255,.7)", lineHeight:1.7, margin:"0 0 32px" }}>
              {panelContent.sub}
            </p>

            <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
              {panelContent.steps.map((s, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:"12px" }}>
                  <div style={{ width:"30px", height:"30px", borderRadius: isCharity ? "10px" : "50%", background:"rgba(255,255,255,.2)", border: isCharity ? "none" : "1.5px solid rgba(255,255,255,.4)", display:"flex", alignItems:"center", justifyContent:"center", fontSize: isCharity ? "14px" : "12px", fontWeight:800, color:"white", flexShrink:0 }}>
                    {s.icon}
                  </div>
                  <span style={{ fontSize:"13px", color:"rgba(255,255,255,.85)", fontWeight:600 }}>{s.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer quote / approval note */}
          <div style={{ position:"relative", zIndex:1, padding:"16px", background:"rgba(255,255,255,.1)", borderRadius:"16px", border:"1px solid rgba(255,255,255,.2)", marginTop:"32px" }}>
            {isCharity ? (
              <>
                <p style={{ fontSize:"12px", color:"rgba(255,255,255,.75)", margin:"0 0 6px", fontWeight:700 }}>
                  {(panelContent as typeof leftCharity).foot.title}
                </p>
                <p style={{ fontSize:"12px", color:"rgba(255,255,255,.65)", margin:0, lineHeight:1.6 }}>
                  {(panelContent as typeof leftCharity).foot.body}
                </p>
              </>
            ) : (
              <>
                <p style={{ fontSize:"13px", color:"rgba(255,255,255,.9)", fontStyle:"italic", margin:"0 0 8px", lineHeight:1.5 }}>
                  {(panelContent as typeof leftUser).foot.quote}
                </p>
                <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                  <div style={{ width:"28px", height:"28px", borderRadius:"50%", background:"rgba(255,255,255,.3)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"13px", fontWeight:800, color:"white" }}>P</div>
                  <span style={{ fontSize:"12px", color:"rgba(255,255,255,.7)", fontWeight:600 }}>
                    {(panelContent as typeof leftUser).foot.name}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Right form ── */}
        <div style={{ background:"var(--card)", padding:"44px 40px", display:"flex", flexDirection:"column", justifyContent:"center", overflowY:"auto", maxHeight:"100vh" }}>
          <div style={{ marginBottom:"18px" }}>
            <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 4px", letterSpacing:"-0.5px" }}>Create your account</h1>
            <p style={{ fontSize:"13px", color:"var(--muted)", margin:0 }}>Free forever. No credit card needed.</p>
          </div>

          {/* Account type toggle */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px", marginBottom:"18px" }}>
            {(["user","charity"] as const).map(type => (
              <button key={type} type="button" onClick={() => setAccountType(type)}
                style={{ padding:"10px 8px", borderRadius:"12px", cursor:"pointer", border:`2px solid ${accountType===type?"#16a34a":"var(--border)"}`, background:accountType===type?"#f0fdf4":"var(--card)", color:accountType===type?"#16a34a":"var(--muted)", fontWeight:700, fontSize:"13px", transition:"all .2s", textAlign:"center" }}>
                {type==="user" ? "\uD83D\uDD04 Regular User" : "\uD83C\uDFE5 Charity / NGO"}
              </button>
            ))}
          </div>

          {/* ══ REGULAR USER ══ */}
          {!isCharity && (
            <>
              <button type="button" onClick={handleGoogle} disabled={googlePending}
                style={{ width:"100%", padding:"11px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--card)", color:"var(--text)", fontSize:"14px", fontWeight:700, cursor:googlePending?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"10px", marginBottom:"14px", opacity:googlePending?0.7:1, transition:"border-color .15s" }}
                onMouseEnter={e => { if (!googlePending) e.currentTarget.style.borderColor="#4285f4"; }}
                onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}>
                {googlePending ? <Spinner/> : <GoogleIcon/>}
                {googlePending ? "Redirecting to Google\u2026" : "Continue with Google"}
              </button>
              <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"16px" }}>
                <div style={{ flex:1, height:"1px", background:"var(--border)" }}/>
                <span style={{ fontSize:"11px", color:"var(--muted)", fontWeight:600 }}>OR WITH EMAIL</span>
                <div style={{ flex:1, height:"1px", background:"var(--border)" }}/>
              </div>

              {userState?.errors?.general && (
                <div style={{ marginBottom:"14px", padding:"11px 14px", borderRadius:"12px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                  {userState.errors.general[0]}
                </div>
              )}

              <form onSubmit={handleUserSubmit} style={{ display:"flex", flexDirection:"column", gap:"13px" }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px" }}>
                  <div>
                    <Lbl text="First Name" req/>
                    <input name="firstName" type="text" placeholder="Rahul" required
                      style={inp(!!userState?.errors?.firstName)} onFocus={onFocus} onBlur={e => onBlur(e, !!userState?.errors?.firstName)}/>
                    {userState?.errors?.firstName && <p style={{ fontSize:"11px", color:"#dc2626", margin:"4px 0 0" }}>{userState.errors.firstName[0]}</p>}
                  </div>
                  <div>
                    <Lbl text="Last Name" req/>
                    <input name="lastName" type="text" placeholder="Sharma" required
                      style={inp(!!userState?.errors?.lastName)} onFocus={onFocus} onBlur={e => onBlur(e, !!userState?.errors?.lastName)}/>
                    {userState?.errors?.lastName && <p style={{ fontSize:"11px", color:"#dc2626", margin:"4px 0 0" }}>{userState.errors.lastName[0]}</p>}
                  </div>
                </div>

                <div>
                  <Lbl text="Email Address" req/>
                  <input name="email" type="email" placeholder="rahul@example.com" required
                    style={inp(!!userState?.errors?.email)} onFocus={onFocus} onBlur={e => onBlur(e, !!userState?.errors?.email)}/>
                  {userState?.errors?.email && <p style={{ fontSize:"11px", color:"#dc2626", margin:"4px 0 0" }}>{userState.errors.email[0]}</p>}
                </div>

                <input type="hidden" name="accountType" value="user"/>

                <div>
                  <Lbl text="Password" req/>
                  <div style={{ position:"relative" }}>
                    <input name="password" type={showPassU?"text":"password"} placeholder="Min. 8 characters" required
                      value={passwordU} onChange={e => setPasswordU(e.target.value)}
                      style={{ ...inp(!!userState?.errors?.password), padding:"11px 44px 11px 14px" }}
                      onFocus={onFocus} onBlur={e => onBlur(e, !!userState?.errors?.password)}/>
                    <button type="button" onClick={() => setShowPassU(p => !p)} tabIndex={-1}
                      style={{ position:"absolute", right:"12px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", display:"flex", padding:0 }}>
                      {showPassU ? <EyeOpen/> : <EyeClosed/>}
                    </button>
                  </div>
                  {passwordU.length > 0 && (() => {
                    const s = strengthOf(passwordU);
                    return (
                      <div style={{ marginTop:"7px" }}>
                        <div style={{ display:"flex", gap:"4px", marginBottom:"3px" }}>
                          {[1,2,3,4].map(i => <div key={i} style={{ flex:1, height:"3px", borderRadius:"2px", background:i<=s?strengthColors[s]:"var(--border)", transition:"background .3s" }}/>)}
                        </div>
                        <p style={{ fontSize:"11px", fontWeight:700, color:strengthColors[s], margin:0 }}>{strengthLabels[s]}</p>
                      </div>
                    );
                  })()}
                  {userState?.errors?.password && <p style={{ fontSize:"11px", color:"#dc2626", margin:"4px 0 0" }}>{userState.errors.password[0]}</p>}
                </div>

                <button type="submit" disabled={userPending}
                  style={{ width:"100%", padding:"13px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:userPending?"not-allowed":"pointer", opacity:userPending?0.75:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.3)", transition:"opacity .2s" }}>
                  {userPending ? <><Spinner color="white"/> Creating account\u2026</> : "Create Free Account \u2192"}
                </button>

                <p style={{ textAlign:"center", fontSize:"11px", color:"var(--muted)", margin:0 }}>
                  By signing up you agree to our{" "}
                  <Link href="/terms" style={{ color:"var(--brand)", textDecoration:"none", fontWeight:600 }}>Terms</Link>{" "}and{" "}
                  <Link href="/privacy" style={{ color:"var(--brand)", textDecoration:"none", fontWeight:600 }}>Privacy Policy</Link>
                </p>
                <p style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", margin:0 }}>
                  Already have an account?{" "}
                  <Link href="/login" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Sign in \u2192</Link>
                </p>
              </form>
            </>
          )}

          {/* ══ CHARITY / NGO ══ */}
          {isCharity && (
            <>
              <div style={{ padding:"11px 14px", borderRadius:"12px", background:"#fffbeb", border:"1px solid #fde68a", fontSize:"12px", color:"#92400e", fontWeight:600, marginBottom:"14px", lineHeight:1.5 }}>
                \u26A0\uFE0F Charity accounts require <strong>admin approval</strong> before accessing EcoSwap. You&apos;ll be notified by email once reviewed.
              </div>

              {charityError && (
                <div style={{ marginBottom:"14px", padding:"11px 14px", borderRadius:"12px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                  {charityError}
                </div>
              )}

              <form onSubmit={handleCharitySubmit} style={{ display:"flex", flexDirection:"column", gap:"12px" }}>
                <div>
                  <Lbl text="Charity / Organisation Name" req/>
                  <input style={inp()} placeholder="e.g. Green Earth Foundation" required
                    value={charityForm.charity_name} onChange={setC("charity_name")} onFocus={onFocus} onBlur={onBlur}/>
                </div>

                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px" }}>
                  <div>
                    <Lbl text="Email Address" req/>
                    <input style={inp()} type="email" placeholder="contact@charity.org" required
                      value={charityForm.email} onChange={setC("email")} onFocus={onFocus} onBlur={onBlur}/>
                  </div>
                  <div>
                    <Lbl text="City / Location"/>
                    <input style={inp()} placeholder="Pune, Maharashtra"
                      value={charityForm.location} onChange={setC("location")} onFocus={onFocus} onBlur={onBlur}/>
                  </div>
                </div>

                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px" }}>
                  <div>
                    <Lbl text="Password" req/>
                    <div style={{ position:"relative" }}>
                      <input style={{ ...inp(), padding:"11px 40px 11px 14px" }} type={showPassC?"text":"password"} placeholder="Min. 8 characters" required
                        value={charityForm.password} onChange={setC("password")} onFocus={onFocus} onBlur={onBlur}/>
                      <button type="button" onClick={() => setShowPassC(p => !p)} tabIndex={-1}
                        style={{ position:"absolute", right:"10px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", display:"flex", padding:0 }}>
                        {showPassC ? <EyeOpen/> : <EyeClosed/>}
                      </button>
                    </div>
                  </div>
                  <div>
                    <Lbl text="Confirm Password" req/>
                    <input style={inp()} type="password" placeholder="Re-enter password" required
                      value={charityForm.confirmPass} onChange={setC("confirmPass")} onFocus={onFocus} onBlur={onBlur}/>
                  </div>
                </div>

                <div>
                  <Lbl text="Primary Category"/>
                  <select style={{ ...inp(), cursor:"pointer" }} value={charityForm.category} onChange={setC("category")} onFocus={onFocus} onBlur={onBlur}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <Lbl text="About Your Organisation"/>
                  <textarea style={{ ...inp(), resize:"none", minHeight:"68px" } as React.CSSProperties}
                    placeholder="Briefly describe your charity's mission and work\u2026"
                    value={charityForm.description} onChange={setC("description")} onFocus={onFocus} onBlur={onBlur}/>
                </div>

                <button type="submit" disabled={charityPending}
                  style={{ width:"100%", padding:"13px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:charityPending?"not-allowed":"pointer", opacity:charityPending?0.75:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.3)", transition:"opacity .2s" }}>
                  {charityPending ? <><Spinner color="white"/> Submitting\u2026</> : "Submit for Approval \u2192"}
                </button>

                <p style={{ textAlign:"center", fontSize:"12px", color:"var(--muted)", margin:0 }}>
                  Already registered?{" "}
                  <Link href="/login" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Sign in \u2192</Link>
                </p>
              </form>
            </>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html:`
  @keyframes spin { to { transform:rotate(360deg) } }
  @media (max-width:768px) {
    .su-panel { display:none !important; }
    .su-grid  { grid-template-columns:1fr !important; }
  }
`}}/>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupPageInner />
    </Suspense>
  );
}
