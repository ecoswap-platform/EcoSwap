"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";

export default function CharityPendingPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"PENDING" | "ACTIVE" | "REJECTED" | "FROZEN" | null>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const [charityName, setCharityName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      setLoading(true);
      try {
        // Get current user email
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { router.push("/login"); return; }
        setEmail(user.email ?? "");

        const res  = await fetch("/api/charity/status");
        const data = await res.json();

        if (!data.isCharity) {
          // Not a charity — redirect to normal profile
          router.push("/profile");
          return;
        }

        // Frozen = admin set is_active=false while status stayed ACTIVE or explicitly FROZEN
        const frozen = data.status === "FROZEN" || (data.status === "ACTIVE" && !data.isActive);
        setIsFrozen(frozen);
        setStatus(frozen ? "FROZEN" : data.status);
        setCharityName(data.charityName ?? "");

        // If fully approved and active, go to dashboard
        if (data.status === "ACTIVE" && data.isActive) {
          router.push("/charity/dashboard");
          return;
        }
      } catch (err) {
        console.error("Charity status check failed:", err);
      } finally {
        setLoading(false);
      }
    };

    checkStatus();
    // Poll every 30 seconds to detect admin approval
    const interval = setInterval(checkStatus, 30_000);
    return () => clearInterval(interval);
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:"16px" }}>
          <svg style={{ animation:"spin 1s linear infinite" }} width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/>
          </svg>
          <p style={{ fontSize:"14px", color:"var(--muted)", fontWeight:600 }}>Checking status…</p>
        </div>
        <style dangerouslySetInnerHTML={{ __html:"@keyframes spin{to{transform:rotate(360deg)}}" }}/>
      </div>
    );
  }

  const isDeclined = status === "REJECTED";
  const isFrozenAcct = isFrozen || status === "FROZEN";

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"24px 16px" }}>
      <div style={{ width:"100%", maxWidth:"520px", background:"var(--card)", borderRadius:"24px", border:"1px solid var(--border)", padding:"48px 40px", boxShadow:"0 16px 48px rgba(0,0,0,.1)", textAlign:"center" }}>

        {/* Icon */}
        <div style={{ width:"72px", height:"72px", borderRadius:"50%", margin:"0 auto 24px", display:"flex", alignItems:"center", justifyContent:"center",
          background: isDeclined ? "#fff1f2" : "#f0fdf4",
          border: `2px solid ${isDeclined ? "#fecdd3" : "#bbf7d0"}`,
        }}>
          {isDeclined ? (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#be123c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          )}
        </div>

        {/* Heading */}
        <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 10px" }}>
          {isFrozenAcct ? "Account Temporarily Suspended" : isDeclined ? "Application Not Approved" : "Application Under Review"}
        </h1>

        {charityName && (
          <p style={{ fontSize:"14px", fontWeight:700, color:"#16a34a", margin:"0 0 6px" }}>
            {charityName}
          </p>
        )}

        <p style={{ fontSize:"14px", color:"var(--muted)", lineHeight:1.7, margin:"0 0 28px" }}>
          {isFrozenAcct
            ? "Your charity account has been temporarily suspended by the admin team. Please contact support for more information."
            : isDeclined
            ? "Unfortunately, your charity application was not approved at this time. Please contact our team for more information."
            : "Your charity registration has been submitted and is pending review by our team. We’ll review your application within 24–48 hours."
          }
        </p>

        {/* Status badge */}
        <div style={{ display:"inline-flex", alignItems:"center", gap:"8px", padding:"8px 16px", borderRadius:"100px", marginBottom:"28px",
          background: isDeclined ? "#fff1f2" : "#f0fdf4",
          border: `1.5px solid ${isDeclined ? "#fecdd3" : "#bbf7d0"}`,
        }}>
          <span style={{ width:"8px", height:"8px", borderRadius:"50%", background: isDeclined ? "#ef4444" : "#22c55e", display:"inline-block",
            animation: isDeclined ? "none" : "ping 1.5s ease-in-out infinite",
          }}/>
          <span style={{ fontSize:"12px", fontWeight:800, color: isDeclined ? "#be123c" : "#15803d" }}>
            {isDeclined ? "Declined" : "Pending Approval"}
          </span>
        </div>

        {/* Email */}
        {email && !isDeclined && (
          <div style={{ padding:"12px 16px", borderRadius:"12px", background:"var(--hover)", border:"1px solid var(--border)", marginBottom:"24px" }}>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:"0 0 3px", fontWeight:600 }}>REGISTERED EMAIL</p>
            <p style={{ fontSize:"13px", color:"var(--text)", fontWeight:700, margin:0 }}>{email}</p>
          </div>
        )}

        {/* What happens next */}
        {!isDeclined && (
          <div style={{ textAlign:"left", padding:"16px 18px", borderRadius:"14px", background:"var(--hover)", border:"1px solid var(--border)", marginBottom:"24px" }}>
            <p style={{ fontSize:"11px", fontWeight:800, color:"var(--muted)", margin:"0 0 12px", letterSpacing:".5px", textTransform:"uppercase" }}>What happens next</p>
            {[
              "Admin team reviews your organisation details",
              "You receive approval notification",
              "Log in to access your charity dashboard",
              "Start posting donation campaigns",
            ].map((step, i) => (
              <div key={step} style={{ display:"flex", alignItems:"flex-start", gap:"10px", marginBottom: i < 3 ? "10px" : 0 }}>
                <div style={{ width:"20px", height:"20px", borderRadius:"50%", background:"#f0fdf4", border:"1.5px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"10px", fontWeight:800, color:"#16a34a", flexShrink:0, marginTop:"1px" }}>{i+1}</div>
                <span style={{ fontSize:"12px", color:"var(--muted)", lineHeight:1.5 }}>{step}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          {isDeclined ? (
            <>
              <Link href="/contact" style={{ display:"block", padding:"12px", borderRadius:"14px", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, textDecoration:"none", textAlign:"center" }}>
                Contact Support
              </Link>
              <button onClick={handleLogout} style={{ padding:"11px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"14px", fontWeight:700, cursor:"pointer" }}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <p style={{ fontSize:"12px", color:"var(--muted)", marginBottom:"4px" }}>This page auto-refreshes every 30 seconds.</p>
              <button onClick={handleLogout} style={{ padding:"11px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"14px", fontWeight:700, cursor:"pointer" }}>
                Sign Out
              </button>
              <Link href="/" style={{ fontSize:"13px", color:"var(--brand)", fontWeight:600, textDecoration:"none" }}>
                ← Back to EcoSwap
              </Link>
            </>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html:`
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes ping  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.3)} }
      `}}/>
    </div>
  );
}
