"use client";

import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "@/providers/language.context";

export default function Footer() {
  const { t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer style={{ background:"var(--card)", borderTop:"1px solid var(--border)", marginTop:"auto" }}>
      <div className="ft-grid" style={{
        maxWidth:"1280px", margin:"0 auto", padding:"56px 24px 0",
        display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr", gap:"40px",
      }}>

        {/* ── Brand column ── */}
        <div className="ft-brand-col">
          <Link href="/items" style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"14px", textDecoration:"none" }}>
            <div style={{ width:"40px", height:"40px", borderRadius:"12px", overflow:"hidden", background:"rgba(22,163,74,.08)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <Image src="/ecoswap-logo.png" alt="EcoSwap" width={36} height={36} style={{ objectFit:"contain" }} />
            </div>
            <span style={{ fontSize:"18px", fontWeight:900, color:"var(--text)", letterSpacing:"-0.5px" }}>
              Eco<span style={{ color:"#16a34a" }}>Swap</span>
            </span>
          </Link>
          <p style={{ fontSize:"13px", color:"var(--muted)", lineHeight:1.75, maxWidth:"260px", margin:"0 0 20px" }}>
            A community marketplace for swapping pre-loved items — zero waste, zero cost, full value.
          </p>
          {/* Social icons */}
          <div className="ft-brand-socials" style={{ display:"flex", gap:"10px" }}>
            {[
              { label:"Twitter/X", path:"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
              { label:"Instagram", path:"M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" },
              { label:"LinkedIn", path:"M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
            ].map(({ label, path }) => (
              <a key={label} href="#" aria-label={label}
                style={{ width:"34px", height:"34px", borderRadius:"9px", border:"1.5px solid var(--border)", background:"var(--hover,#f3f4f6)", display:"flex", alignItems:"center", justifyContent:"center", transition:"border-color .15s, background .15s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor="#16a34a"; (e.currentTarget as HTMLAnchorElement).style.background="#f0fdf4"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor="var(--border)"; (e.currentTarget as HTMLAnchorElement).style.background="var(--hover,#f3f4f6)"; }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--muted)"><path d={path}/></svg>
              </a>
            ))}
          </div>
        </div>

        {/* ── Link columns wrapper for mobile 2-col grid ── */}
        <div className="ft-links-grid" style={{ display:"contents" }}>
        {/* ── Marketplace ── */}
        <div className="ft-link-col">
          <h4 style={{ fontSize:"12px", fontWeight:800, color:"var(--text)", textTransform:"uppercase", letterSpacing:".6px", margin:"0 0 14px" }}>Marketplace</h4>
          <div style={{ display:"flex", flexDirection:"column", gap:"9px" }}>
            {[
              { label: t("nav.browse"),       href:"/items" },
              { label: t("nav.listItem"),     href:"/items/add" },
              { label: t("nav.donations"),    href:"/donations" },
              { label: t("nav.wishlist"),     href:"/wishlist" },
              { label: t("nav.notifications"),href:"/notifications" },
            ].map(({ label, href }) => (
              <Link key={href} href={href}
                style={{ fontSize:"13px", color:"var(--muted)", textDecoration:"none", fontWeight:500 }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = "#16a34a")}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--muted)")}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* ── Account ── */}
        <div className="ft-link-col">
          <h4 style={{ fontSize:"12px", fontWeight:800, color:"var(--text)", textTransform:"uppercase", letterSpacing:".6px", margin:"0 0 14px" }}>Account</h4>
          <div style={{ display:"flex", flexDirection:"column", gap:"9px" }}>
            {[
              { label: t("nav.profile"),    href:"/profile" },
              { label: t("nav.myListings"),href:"/profile?tab=listings" },
              { label: t("nav.mySwaps"),   href:"/profile?tab=swaps" },
              { label: t("auth.logIn"),    href:"/login" },
              { label: t("auth.signUp"),   href:"/signup" },
            ].map(({ label, href }) => (
              <Link key={href} href={href}
                style={{ fontSize:"13px", color:"var(--muted)", textDecoration:"none", fontWeight:500 }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = "#16a34a")}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--muted)")}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* ── Company ── */}
        <div className="ft-link-col">
          <h4 style={{ fontSize:"12px", fontWeight:800, color:"var(--text)", textTransform:"uppercase", letterSpacing:".6px", margin:"0 0 14px" }}>Company</h4>
          <div style={{ display:"flex", flexDirection:"column", gap:"9px" }}>
            {[
              { label:t("footerNav.howItWorks"),   href:"/how-it-works" },
              { label:t("footerNav.about"),       href:"/about" },
              { label:t("footerNav.safety"),    href:"/safety" },
              { label:t("footerNav.contact"),        href:"/contact" },
              { label:t("footerNav.privacy"), href:"/privacy" },
              { label:t("footerNav.terms"),   href:"/terms" },
            ].map(({ label, href }) => (
              <Link key={href} href={href}
                style={{ fontSize:"13px", color:"var(--muted)", textDecoration:"none", fontWeight:500 }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = "#16a34a")}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--muted)")}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        </div>{/* end ft-links-grid */}
      </div>

      {/* ── Bottom bar ── */}
      <div className="ft-bottom" style={{
        maxWidth:"1280px", margin:"0 auto",
        padding:"20px 24px", marginTop:"40px",
        borderTop:"1px solid var(--border)",
        display:"flex", alignItems:"center", justifyContent:"space-between",
        flexWrap:"wrap", gap:"12px",
      }}>
        <p style={{ fontSize:"12px", color:"var(--muted)", margin:0 }}>
          © {year} EcoSwap. Made with ♻️ in Pune, India.
        </p>
        <div className="ft-bottom-right" style={{ display:"flex", alignItems:"center", gap:"16px" }}>
          <Link href="/privacy" style={{ fontSize:"12px", color:"var(--muted)", textDecoration:"none" }}>Privacy</Link>
          <Link href="/terms"   style={{ fontSize:"12px", color:"var(--muted)", textDecoration:"none" }}>Terms</Link>
          <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"4px 12px", borderRadius:"100px", background:"#f0fdf4", border:"1px solid #bbf7d0" }}>
            <span style={{ width:"6px", height:"6px", borderRadius:"50%", background:"#22c55e", display:"inline-block" }}/>
            <span style={{ fontSize:"11px", fontWeight:700, color:"#15803d" }}>Free & Open</span>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html:`
        /* Tablet: 2-col layout */
        @media(max-width:900px){
          .ft-grid { grid-template-columns: 1fr 1fr !important; gap:32px !important; }
        }
        /* Mobile: clean stacked layout */
        @media(max-width:600px){
          footer { padding-top: 0 !important; }
          .ft-grid {
            grid-template-columns: 1fr !important;
            gap: 0 !important;
            padding: 0 !important;
          }
          /* Brand column: compact top band */
          .ft-brand-col {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            padding: 28px 20px 20px !important;
            border-bottom: 1px solid var(--border) !important;
          }
          .ft-brand-col p { max-width: 100% !important; }
          .ft-brand-socials { justify-content: center !important; }
          /* Link columns: 2-across grid */
          .ft-links-grid {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0 !important;
            padding: 0 !important;
          }
          .ft-link-col {
            padding: 20px 20px !important;
            border-bottom: 1px solid var(--border) !important;
          }
          .ft-link-col:nth-child(odd) { border-right: 1px solid var(--border) !important; }
          /* Bottom bar: centered on mobile */
          .ft-bottom {
            flex-direction: column !important;
            align-items: center !important;
            text-align: center !important;
            gap: 10px !important;
            padding: 16px 20px !important;
          }
          .ft-bottom-right { justify-content: center !important; }
        }
      `}} />
    </footer>
  );
}
