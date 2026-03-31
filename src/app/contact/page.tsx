"use client";
import { useState } from "react";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";

export default function ContactPage() {
  const [status, setStatus] = useState<"idle"|"sending"|"sent"|"error">("idle");
  const [form,   setForm]   = useState({ name:"", email:"", subject:"", message:"" });
  const [errMsg, setErrMsg] = useState("");

  const inp: React.CSSProperties = {
    width:"100%", padding:"12px 14px", borderRadius:"12px",
    border:"1.5px solid var(--border)", background:"var(--hover)",
    color:"var(--text)", fontSize:"14px", fontFamily:"inherit",
    outline:"none", boxSizing:"border-box",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to send");
      setStatus("sent");
    } catch (err: any) {
      setErrMsg(err.message ?? "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  const channels = [
    {
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
      label: "Email", value: "support@ecoswap.in", href: "mailto:support@ecoswap.in",
    },
    {
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>,
      label: "Location", value: "Pune, Maharashtra, India", href: "#",
    },
  ];

  return (
    <div style={{ minHeight:"100vh", background:"var(--bg)" }}>
      <Navbar />
      <section style={{ background:"linear-gradient(135deg,#052e1a,#166534)", padding:"64px 24px", textAlign:"center" }}>
        <h1 style={{ fontSize:"clamp(26px,5vw,44px)", fontWeight:900, color:"white", margin:"0 0 12px" }}>Get in touch</h1>
        <p style={{ fontSize:"16px", color:"rgba(255,255,255,.75)", maxWidth:"480px", margin:"0 auto" }}>
          Have a question, found a bug, or want to partner with us? We'd love to hear from you.
        </p>
      </section>

      <section className="ct-layout">
        <div>
          <h2 style={{ fontSize:"20px", fontWeight:900, color:"var(--text)", margin:"0 0 24px" }}>Contact us directly</h2>
          <div style={{ display:"flex", flexDirection:"column", gap:"16px", marginBottom:"32px" }}>
            {channels.map(ch => (
              <a key={ch.label} href={ch.href} style={{ display:"flex", alignItems:"center", gap:"14px", padding:"16px 18px", background:"var(--card)", border:"1px solid var(--border)", borderRadius:"14px", textDecoration:"none" }}
                onMouseEnter={e=>(e.currentTarget.style.borderColor="#16a34a")}
                onMouseLeave={e=>(e.currentTarget.style.borderColor="var(--border)")}>
                <div style={{ width:"40px", height:"40px", borderRadius:"12px", background:"rgba(22,163,74,.1)", display:"flex", alignItems:"center", justifyContent:"center", color:"#16a34a", flexShrink:0 }}>{ch.icon}</div>
                <div>
                  <p style={{ fontSize:"11px", fontWeight:700, color:"var(--muted)", margin:"0 0 2px", textTransform:"uppercase", letterSpacing:".4px" }}>{ch.label}</p>
                  <p style={{ fontSize:"14px", fontWeight:600, color:"var(--text)", margin:0 }}>{ch.value}</p>
                </div>
              </a>
            ))}
          </div>
          <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"16px", padding:"20px", marginBottom:"16px" }}>
            <p style={{ fontSize:"13px", fontWeight:700, color:"var(--text)", margin:"0 0 6px" }}>Response time</p>
            <p style={{ fontSize:"13px", color:"var(--muted)", margin:0, lineHeight:1.6 }}>We typically respond within 24 hours on weekdays. For urgent issues, mention "URGENT" in your subject.</p>
          </div>
          <div style={{ display:"flex", gap:"10px", alignItems:"flex-start", padding:"14px 16px", background:"rgba(22,163,74,.06)", border:"1px solid rgba(22,163,74,.18)", borderRadius:"12px" }}>
            <svg width="16" height="16" style={{ flexShrink:0, marginTop:"2px" }} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <p style={{ fontSize:"12px", color:"var(--muted)", margin:0, lineHeight:1.6 }}>Messages are sent securely via Resend — you'll receive an auto-reply confirming we got your message.</p>
          </div>
        </div>

        <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:"20px", padding:"28px" }}>
          {status === "sent" ? (
            <div style={{ textAlign:"center", padding:"32px 0" }}>
              <div style={{ width:"56px", height:"56px", borderRadius:"50%", background:"#f0fdf4", border:"2px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <h3 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 8px" }}>Message sent!</h3>
              <p style={{ fontSize:"13px", color:"var(--muted)", marginBottom:"20px", lineHeight:1.6 }}>We'll get back to you at <strong>{form.email}</strong> within 24 hours. Check your inbox for a confirmation email.</p>
              <button onClick={() => { setStatus("idle"); setForm({ name:"", email:"", subject:"", message:"" }); }}
                style={{ padding:"9px 22px", borderRadius:"100px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"13px", fontWeight:700, cursor:"pointer" }}>
                Send another →
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
              <h2 style={{ fontSize:"18px", fontWeight:800, color:"var(--text)", margin:"0 0 4px" }}>Send a message</h2>
              <div className="ct-name-email">
                <div>
                  <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px" }}>Name *</label>
                  <input style={inp} placeholder="Your name" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} required
                    onFocus={e=>{e.currentTarget.style.borderColor="#16a34a";e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)";}}
                    onBlur={e=>{e.currentTarget.style.borderColor="var(--border)";e.currentTarget.style.boxShadow="none";}}/>
                </div>
                <div>
                  <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px" }}>Email *</label>
                  <input style={inp} type="email" placeholder="you@example.com" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))} required
                    onFocus={e=>{e.currentTarget.style.borderColor="#16a34a";e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)";}}
                    onBlur={e=>{e.currentTarget.style.borderColor="var(--border)";e.currentTarget.style.boxShadow="none";}}/>
                </div>
              </div>
              <div>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px" }}>Subject *</label>
                <input style={inp} placeholder="What's it about?" value={form.subject} onChange={e=>setForm(p=>({...p,subject:e.target.value}))} required
                  onFocus={e=>{e.currentTarget.style.borderColor="#16a34a";e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)";}}
                  onBlur={e=>{e.currentTarget.style.borderColor="var(--border)";e.currentTarget.style.boxShadow="none";}}/>
              </div>
              <div>
                <label style={{ fontSize:"12px", fontWeight:700, color:"var(--text)", display:"block", marginBottom:"6px" }}>Message *</label>
                <textarea style={{...inp, resize:"none"} as React.CSSProperties} rows={5} placeholder="Tell us more…" value={form.message} onChange={e=>setForm(p=>({...p,message:e.target.value}))} required
                  onFocus={e=>{e.currentTarget.style.borderColor="#16a34a";e.currentTarget.style.boxShadow="0 0 0 3px rgba(22,163,74,.12)";}}
                  onBlur={e=>{e.currentTarget.style.borderColor="var(--border)";e.currentTarget.style.boxShadow="none";}}/>
              </div>
              {status === "error" && (
                <div style={{ padding:"10px 14px", borderRadius:"10px", background:"#fff1f2", border:"1px solid #fecdd3", fontSize:"13px", color:"#be123c", fontWeight:600 }}>
                  {errMsg}
                </div>
              )}
              <button type="submit" disabled={status === "sending"}
                style={{ width:"100%", padding:"13px", borderRadius:"12px", border:"none", background: status==="sending" ? "var(--muted)" : "linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, cursor:status==="sending"?"not-allowed":"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
                {status === "sending" ? (
                  <><svg style={{animation:"spin .8s linear infinite"}} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" opacity=".2"/><path d="M12 2a10 10 0 019.8 8"/></svg>Sending…</>
                ) : "Send Message →"}
              </button>
            </form>
          )}
        </div>
      </section>
      <style dangerouslySetInnerHTML={{ __html:`
        .ct-layout {
          max-width: 920px;
          margin: 0 auto;
          padding: 48px 20px 64px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          align-items: start;
        }
        .ct-name-email {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (max-width: 680px) {
          .ct-layout {
            grid-template-columns: 1fr;
            padding: 32px 16px 48px;
            gap: 28px;
          }
          .ct-name-email {
            grid-template-columns: 1fr;
          }
        }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}} />
      <Footer />
    </div>
  );
}
