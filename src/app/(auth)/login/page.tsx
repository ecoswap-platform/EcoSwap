"use client";

import { useActionState, Suspense, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { LoginAction, signInWithGoogle } from "@/utils/actions/action";
import { FormState } from "@/lib/definations/defination";

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 33.1 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 19.7-8 19.7-20 0-1.3-.1-2.7-.1-4z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.5 16 19 12 24 12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.5 35.5 26.9 36 24 36c-5.2 0-9.7-3-11.3-7.3l-6.5 5C9.5 39.6 16.3 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.6l6.2 5.2C41 35.2 44 30 44 24c0-1.3-.1-2.7-.4-4z"/>
  </svg>
);
const Spinner = () => (
  <svg style={{ width:"16px", height:"16px", animation:"spin 1s linear infinite" }} fill="none" viewBox="0 0 24 24">
    <circle style={{ opacity:.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path style={{ opacity:.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
  </svg>
);
// Single SVG eye — no emoji, no duplicates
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

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo   = searchParams.get("redirectTo") ?? "/items";
  const oauthError   = searchParams.get("error");

  const [state, formAction, pending] = useActionState(LoginAction, { errors: {} } as FormState);
  const [showPass, setShowPass] = useState(false);
  const [googlePending, startGoogle] = useTransition();
  const handleGoogle = () => startGoogle(async () => { await signInWithGoogle(); });

  const inp = (hasErr?: boolean): React.CSSProperties => ({
    width:"100%", borderRadius:"12px", fontSize:"14px", outline:"none", boxSizing:"border-box",
    background:"var(--input-bg)", color:"var(--text)",
    border:`1.5px solid ${hasErr ? "#fca5a5" : "var(--input-border)"}`,
  });
  const focus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.currentTarget.style.borderColor = "#16a34a";
    e.currentTarget.style.boxShadow   = "0 0 0 3px rgba(22,163,74,.12)";
  };
  const blur = (e: React.FocusEvent<HTMLInputElement>, hasErr?: boolean) => {
    e.currentTarget.style.borderColor = hasErr ? "#fca5a5" : "var(--input-border)";
    e.currentTarget.style.boxShadow   = "none";
  };

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:"920px", display:"grid", gridTemplateColumns:"1fr 1fr", borderRadius:"28px", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,.14)", border:"1px solid var(--border)" }}>

        {/* Left green panel */}
        <div className="lp-panel" style={{ background:"linear-gradient(160deg,#052e1a 0%,#14532d 45%,#16a34a 80%,#22c55e 100%)", padding:"52px 44px", display:"flex", flexDirection:"column", justifyContent:"space-between", position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute", top:"-80px", right:"-80px", width:"280px", height:"280px", borderRadius:"50%", background:"rgba(255,255,255,.06)" }}/>
          <div style={{ position:"absolute", bottom:"-60px", left:"-40px", width:"220px", height:"220px", borderRadius:"50%", background:"rgba(255,255,255,.05)" }}/>
          <div style={{ position:"relative", zIndex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"48px" }}>
              <div style={{ width:"38px", height:"38px", borderRadius:"12px", background:"rgba(255,255,255,.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"20px" }}>🌿</div>
              <span style={{ fontSize:"20px", fontWeight:900, color:"white", letterSpacing:"-0.5px" }}>ecoswap</span>
            </div>
            <h2 style={{ fontSize:"32px", fontWeight:900, color:"white", lineHeight:1.15, margin:"0 0 16px" }}>
              Give what<br/>you have,<br/><span style={{ color:"#86efac" }}>take what<br/>you need.</span>
            </h2>
            <p style={{ fontSize:"14px", color:"rgba(255,255,255,.7)", lineHeight:1.7, margin:0 }}>Join thousands of neighbors swapping items and reducing waste every day.</p>
          </div>
          <div style={{ position:"relative", zIndex:1, display:"flex", flexDirection:"column", gap:"10px" }}>
            {[{ icon:"lock", text:"Secure & verified community" },{ icon:"recycle", text:"50,000+ items swapped locally" },{ icon:"leaf", text:"Zero waste, zero cost" }].map((b,i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                <div style={{ width:"32px", height:"32px", borderRadius:"10px", background:"rgba(255,255,255,.15)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"15px" }}>{b.icon === "lock" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>}
              {b.icon === "recycle" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1.5 8.5 7 8.5 7 3"/><path d="M7 8.5C8.5 5 11.5 3 15 3a9 9 0 019 9"/><polyline points="22.5 15.5 17 15.5 17 21"/><path d="M17 15.5C15.5 19 12.5 21 9 21a9 9 0 01-9-9"/></svg>}
              {b.icon === "leaf" && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 8C8 10 5.9 16.17 3.82 19.36"/><path d="M21 3L3 21"/><path d="M17 8C17 8 17.5 3 12 3s-5 5-5 5v1"/></svg>}</div>
                <span style={{ fontSize:"13px", color:"rgba(255,255,255,.8)", fontWeight:500 }}>{b.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right form */}
        <div style={{ background:"var(--card)", padding:"52px 44px", display:"flex", flexDirection:"column", justifyContent:"center" }}>
          <div style={{ marginBottom:"28px" }}>
            <h1 style={{ fontSize:"26px", fontWeight:900, color:"var(--text)", margin:"0 0 6px", letterSpacing:"-0.5px" }}>Welcome back</h1>
            <p style={{ fontSize:"14px", color:"var(--muted)", margin:0 }}>Sign in to your EcoSwap account</p>
          </div>

          {oauthError && (
            <div style={{ marginBottom:"16px", padding:"12px 16px", borderRadius:"12px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
              {oauthError === "no_code" ? "Google sign-in was cancelled." : "Google sign-in failed. Please try again."}
            </div>
          )}
          {state?.errors?.general && (
            <div style={{ marginBottom:"20px", padding:"12px 16px", borderRadius:"12px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
              {state.errors.general[0]}
            </div>
          )}

          {/* Google */}
          <button type="button" onClick={handleGoogle} disabled={googlePending}
            style={{ width:"100%", padding:"12px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--card)", color:"var(--text)", fontSize:"14px", fontWeight:700, cursor:googlePending?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:"10px", marginBottom:"20px", opacity:googlePending?0.7:1, transition:"border-color .15s, opacity .15s" }}
            onMouseEnter={e => { if(!googlePending) e.currentTarget.style.borderColor="#4285f4"; }}
            onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}>
            {googlePending ? <Spinner/> : <GoogleIcon/>}
            {googlePending ? "Redirecting to Google…" : "Continue with Google"}
          </button>

          <div style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"20px" }}>
            <div style={{ flex:1, height:"1px", background:"var(--border)" }}/>
            <span style={{ fontSize:"12px", color:"var(--muted)", fontWeight:600 }}>OR SIGN IN WITH EMAIL</span>
            <div style={{ flex:1, height:"1px", background:"var(--border)" }}/>
          </div>

          <form action={formAction} style={{ display:"flex", flexDirection:"column", gap:"18px" }}>
            <input type="hidden" name="redirectTo" value={redirectTo}/>

            {/* Email */}
            <div>
              <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"7px", letterSpacing:".3px" }}>EMAIL ADDRESS</label>
              <input name="email" type="email" placeholder="you@example.com" required
                style={{ ...inp(!!state?.errors?.email), padding:"12px 14px" }}
                onFocus={focus} onBlur={e => blur(e, !!state?.errors?.email)}/>
              {state?.errors?.email && <p style={{ fontSize:"12px", color:"#dc2626", margin:"5px 0 0" }}>{state.errors.email[0]}</p>}
            </div>

            {/* Password — ONE eye button only */}
            <div>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"7px" }}>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", letterSpacing:".3px" }}>PASSWORD</label>
                <Link href="/forgot-password" style={{ fontSize:"12px", color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Forgot password?</Link>
              </div>
              <div style={{ position:"relative" }}>
                <input name="password" type={showPass ? "text" : "password"} placeholder="••••••••" required
                  style={{ ...inp(!!state?.errors?.password), padding:"12px 46px 12px 14px" }}
                  onFocus={focus} onBlur={e => blur(e, !!state?.errors?.password)}/>
                {/* Single eye toggle */}
                <button type="button" onClick={() => setShowPass(p => !p)} tabIndex={-1}
                  style={{ position:"absolute", right:"12px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", display:"flex", alignItems:"center", padding:0, lineHeight:1 }}>
                  {showPass ? <EyeOpen/> : <EyeClosed/>}
                </button>
              </div>
              {state?.errors?.password && <p style={{ fontSize:"12px", color:"#dc2626", margin:"5px 0 0" }}>{state.errors.password[0]}</p>}
            </div>

            <button type="submit" disabled={pending}
              style={{ width:"100%", padding:"13px", borderRadius:"14px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:pending?"not-allowed":"pointer", opacity:pending?0.75:1, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.35)", transition:"opacity .2s" }}>
              {pending ? <><Spinner/> Signing in…</> : "Sign In →"}
            </button>

            <p style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", margin:0 }}>
              Don&apos;t have an account?{" "}
              <Link href="/signup" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Create one free →</Link>
            </p>
            <p style={{ textAlign:"center", fontSize:"12px", color:"var(--muted)", margin:"6px 0 0" }}>
              Charity or NGO?{" "}
              <Link href="/signup?tab=charity" style={{ color:"var(--brand)", fontWeight:700, textDecoration:"none" }}>Register as organisation →</Link>
            </p>
          </form>
        </div>
      </div>
      <style>{`
        @keyframes spin { to { transform:rotate(360deg) } }
        @media (max-width:768px) { .lp-panel { display:none !important; } div[style*="grid-template-columns"] { grid-template-columns:1fr !important; } }
      `}</style>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center" }}><p style={{ color:"var(--muted)" }}>Loading…</p></div>}>
      <LoginForm/>
    </Suspense>
  );
}