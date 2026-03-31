"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const _supabase = createClient();

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState("");
  const [status,  setStatus]  = useState<"idle"|"sending"|"sent"|"error">("idle");
  const [errMsg,  setErrMsg]  = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrMsg("");

    const { error } = await _supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      setErrMsg(error.message ?? "Something went wrong. Please try again.");
      setStatus("error");
    } else {
      setStatus("sent");
    }
  };

  const inp: React.CSSProperties = {
    width:"100%", padding:"12px 14px", borderRadius:"12px",
    border:"1.5px solid var(--border)", background:"var(--hover)",
    color:"var(--text)", fontSize:"14px", fontFamily:"inherit",
    outline:"none", boxSizing:"border-box",
  };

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
          <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 6px", letterSpacing:"-0.5px" }}>Forgot your password?</h1>
          <p style={{ fontSize:"14px", color:"var(--muted)", margin:0, lineHeight:1.5 }}>
            Enter your email and we'll send you a link to reset it.
          </p>
        </div>

        <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"28px" }}>
          {status === "sent" ? (
            <div style={{ textAlign:"center", padding:"8px 0" }}>
              <div style={{ width:"56px", height:"56px", borderRadius:"50%", background:"#f0fdf4", border:"2px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <h2 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 10px" }}>Check your inbox</h2>
              <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.65, margin:"0 0 20px" }}>
                We've sent a password reset link to <strong style={{ color:"var(--text)" }}>{email}</strong>.
                The link expires in <strong>1 hour</strong>.
              </p>
              <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 20px", lineHeight:1.5 }}>
                Didn't receive it? Check your spam folder, or{" "}
                <button onClick={() => { setStatus("idle"); setEmail(""); }} style={{ background:"none", border:"none", color:"var(--brand)", fontWeight:700, cursor:"pointer", fontSize:"12px", padding:0 }}>
                  try again
                </button>.
              </p>
              <Link href="/login" style={{ display:"inline-flex", alignItems:"center", gap:"6px", padding:"10px 22px", borderRadius:"100px", background:"var(--hover)", border:"1.5px solid var(--border)", color:"var(--text)", fontSize:"13px", fontWeight:700, textDecoration:"none" }}>
                ← Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
              <div>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px", letterSpacing:".4px" }}>EMAIL ADDRESS</label>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" required style={inp}
                  onFocus={e => { e.currentTarget.style.borderColor="#16a34a"; e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)"; }}
                  onBlur={e => { e.currentTarget.style.borderColor="var(--border)"; e.currentTarget.style.boxShadow="none"; }}
                />
              </div>

              {status === "error" && (
                <div style={{ padding:"10px 14px", borderRadius:"10px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                  {errMsg}
                </div>
              )}

              <button type="submit" disabled={status === "sending"}
                style={{ width:"100%", padding:"13px", borderRadius:"12px", border:"none", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:status==="sending"?"not-allowed":"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", boxShadow:"0 4px 20px rgba(22,163,74,.25)", opacity:status==="sending"?0.75:1 }}>
                {status === "sending" ? (
                  <>
                    <svg style={{animation:"spin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>
                    Sending link…
                  </>
                ) : "Send Reset Link →"}
              </button>

              <Link href="/login" style={{ textAlign:"center", fontSize:"13px", color:"var(--muted)", textDecoration:"none", display:"block" }}>
                ← Back to Login
              </Link>
            </form>
          )}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html:`@keyframes spin{to{transform:rotate(360deg)}}` }} />
    </div>
  );
}
