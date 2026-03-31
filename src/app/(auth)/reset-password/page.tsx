"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const _supabase = createClient();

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

export default function ResetPasswordPage() {
  const router = useRouter();

  const [ready,       setReady]       = useState(false);  // session confirmed
  const [invalid,     setInvalid]     = useState(false);  // bad/expired link
  const [password,    setPassword]    = useState("");
  const [confirm,     setConfirm]     = useState("");
  const [showPw,      setShowPw]      = useState(false);
  const [showCf,      setShowCf]      = useState(false);
  const [status,      setStatus]      = useState<"idle"|"saving"|"done"|"error">("idle");
  const [errMsg,      setErrMsg]      = useState("");

  // ── Listen for the PASSWORD_RECOVERY event that Supabase fires  ──────────
  // When user clicks the reset link, Supabase sets a session via the URL hash.
  // onAuthStateChange fires with event = "PASSWORD_RECOVERY".
  useEffect(() => {
    const { data: { subscription } } = _supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          setReady(true);
        }
      }
    );

    // Also check if we already have a valid session (e.g. after code exchange in callback)
    _supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
    });

    // If no event fires within 4s, assume link is invalid/expired
    const timeout = setTimeout(() => {
      setReady(prev => {
        if (!prev) setInvalid(true);
        return prev;
      });
    }, 4000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const strength = password.length === 0 ? 0
    : password.length < 6  ? 1
    : password.length < 10 ? 2
    : /[A-Z]/.test(password) && /[0-9]/.test(password) ? 4 : 3;
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["", "#ef4444", "#f59e0b", "#3b82f6", "#16a34a"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg("");
    if (password.length < 8) { setErrMsg("Password must be at least 8 characters."); return; }
    if (password !== confirm)  { setErrMsg("Passwords do not match."); return; }

    setStatus("saving");
    const { data: { user }, error } = await _supabase.auth.updateUser({ password });
    if (error) {
      setErrMsg(error.message ?? "Failed to update password. Please try again.");
      setStatus("error");
    } else {
      // Send confirmation email via API (non-fatal)
      try {
        if (user?.email) {
          await fetch("/api/auth/password-changed", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: user.email, name: user.user_metadata?.full_name ?? "there" }),
          });
        }
      } catch {}
      setStatus("done");
      setTimeout(() => { router.replace("/login?message=password_updated"); }, 2500);
    }
  };

  const inp: React.CSSProperties = {
    width:"100%", padding:"12px 46px 12px 14px", borderRadius:"12px",
    border:"1.5px solid var(--border)", background:"var(--hover)",
    color:"var(--text)", fontSize:"14px", fontFamily:"inherit",
    outline:"none", boxSizing:"border-box",
  };

  // ── Invalid / expired link ───────────────────────────────────────────────
  if (invalid) return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:"420px", background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"36px", textAlign:"center" }}>
        <div style={{ width:"56px", height:"56px", borderRadius:"50%", background:"#fff1f2", border:"2px solid #fecdd3", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#be123c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        </div>
        <h2 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 10px" }}>Link expired or invalid</h2>
        <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.65, margin:"0 0 24px" }}>
          This password reset link has expired or already been used. Reset links are valid for <strong>1 hour</strong>.
        </p>
        <Link href="/forgot-password" style={{ display:"inline-flex", alignItems:"center", gap:"6px", padding:"11px 24px", borderRadius:"12px", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"13px", fontWeight:800, textDecoration:"none", boxShadow:"0 4px 16px rgba(22,163,74,.25)" }}>
          Request new link →
        </Link>
      </div>
    </div>
  );

  // ── Loading (waiting for session) ────────────────────────────────────────
  if (!ready) return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ textAlign:"center" }}>
        <svg style={{ animation:"spin .9s linear infinite", marginBottom:"16px" }} width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
          <circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/>
        </svg>
        <p style={{ fontSize:"14px", color:"var(--muted)", fontWeight:600 }}>Verifying reset link…</p>
      </div>
      <style dangerouslySetInnerHTML={{ __html:`@keyframes spin{to{transform:rotate(360deg)}}` }} />
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:"420px" }}>

        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:"32px" }}>
          <div style={{ width:"52px", height:"52px", borderRadius:"16px", background:"linear-gradient(135deg,#16a34a,#166534)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 14px", boxShadow:"0 4px 20px rgba(22,163,74,.3)" }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
            </svg>
          </div>
          <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 6px", letterSpacing:"-0.5px" }}>Set new password</h1>
          <p style={{ fontSize:"14px", color:"var(--muted)", margin:0, lineHeight:1.5 }}>
            Choose a strong password for your EcoSwap account.
          </p>
        </div>

        <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"28px" }}>
          {status === "done" ? (
            <div style={{ textAlign:"center", padding:"8px 0" }}>
              <div style={{ width:"56px", height:"56px", borderRadius:"50%", background:"#f0fdf4", border:"2px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <h2 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 10px" }}>Password updated!</h2>
              <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.65, margin:"0 0 4px" }}>
                Your password has been changed successfully.
              </p>
              <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 20px" }}>Redirecting you to login…</p>
              <div style={{ width:"100%", height:"3px", borderRadius:"2px", background:"var(--hover)", overflow:"hidden" }}>
                <div style={{ height:"100%", background:"linear-gradient(90deg,#16a34a,#22c55e)", animation:"progress 2.5s linear forwards" }} />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:"18px" }}>

              {/* New password */}
              <div>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px", letterSpacing:".4px" }}>NEW PASSWORD</label>
                <div style={{ position:"relative" }}>
                  <input
                    type={showPw ? "text" : "password"}
                    value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="Min. 8 characters" required style={inp}
                    onFocus={e => { e.currentTarget.style.borderColor="#16a34a"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)"; }}
                    onBlur={e  => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.boxShadow="none"; }}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} tabIndex={-1}
                    style={{ position:"absolute", right:"12px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", padding:0, display:"flex" }}>
                    {showPw ? <EyeOpen/> : <EyeClosed/>}
                  </button>
                </div>
                {password.length > 0 && (
                  <div style={{ marginTop:"8px" }}>
                    <div style={{ display:"flex", gap:"4px", marginBottom:"4px" }}>
                      {[1,2,3,4].map(i => (
                        <div key={i} style={{ flex:1, height:"3px", borderRadius:"2px", background:i<=strength?strengthColors[strength]:"var(--border)", transition:"background .3s" }}/>
                      ))}
                    </div>
                    <p style={{ fontSize:"11px", fontWeight:700, color:strengthColors[strength], margin:0 }}>{strengthLabels[strength]}</p>
                  </div>
                )}
              </div>

              {/* Confirm password */}
              <div>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px", letterSpacing:".4px" }}>CONFIRM PASSWORD</label>
                <div style={{ position:"relative" }}>
                  <input
                    type={showCf ? "text" : "password"}
                    value={confirm} onChange={e => setConfirm(e.target.value)}
                    placeholder="Repeat your password" required style={{
                      ...inp,
                      borderColor: confirm && confirm !== password ? "#fca5a5" : "var(--border)",
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor="#16a34a"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)"; }}
                    onBlur={e  => { e.currentTarget.style.borderColor = (confirm && confirm !== password) ? "#fca5a5" : "var(--border)"; e.currentTarget.style.boxShadow="none"; }}
                  />
                  <button type="button" onClick={() => setShowCf(p => !p)} tabIndex={-1}
                    style={{ position:"absolute", right:"12px", top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"var(--muted)", padding:0, display:"flex" }}>
                    {showCf ? <EyeOpen/> : <EyeClosed/>}
                  </button>
                </div>
                {confirm && confirm !== password && (
                  <p style={{ fontSize:"11px", color:"#dc2626", margin:"5px 0 0", fontWeight:600 }}>Passwords do not match</p>
                )}
                {confirm && confirm === password && password.length >= 8 && (
                  <p style={{ fontSize:"11px", color:"#16a34a", margin:"5px 0 0", fontWeight:600, display:"flex", alignItems:"center", gap:"4px" }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Passwords match
                  </p>
                )}
              </div>

              {/* Error */}
              {(status === "error" || errMsg) && (
                <div style={{ padding:"10px 14px", borderRadius:"10px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                  {errMsg}
                </div>
              )}

              <button type="submit" disabled={status === "saving" || password !== confirm || password.length < 8}
                style={{ width:"100%", padding:"13px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:(status==="saving"||password!==confirm||password.length<8)?"not-allowed":"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.25)", opacity:(status==="saving"||password!==confirm||password.length<8)?0.65:1, transition:"opacity .2s" }}>
                {status === "saving" ? (
                  <>
                    <svg style={{animation:"spin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
                    Updating password…
                  </>
                ) : "Update Password →"}
              </button>

              <Link href="/login" style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", textDecoration:"none", display:"block" }}>
                ← Back to Login
              </Link>
            </form>
          )}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html:`
        @keyframes spin     { to { transform: rotate(360deg) } }
        @keyframes progress { from { width: 0% } to { width: 100% } }
      `}} />
    </div>
  );
}
