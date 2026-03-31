"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUserContext } from "@/providers/user.context";
import EcoSwapLoading from "@/components/EcoSwapLoading";
import ItemForm from "@/components/items/ItemForm";
import Navbar from "@/components/navbar/Navbar";

export default function AddItemPage() {
  const router = useRouter();
  const { authState, profile } = useUserContext();
  const [charityBlocked, setCharityBlocked] = useState(false);

  useEffect(() => {
    if (authState === "out") {
      router.replace("/login?redirectTo=/items/add");
      return;
    }
    if (authState === "in" && (profile?.role === "charity" || profile?.is_charity)) {
      setCharityBlocked(true);
    }
  }, [authState, profile?.role, profile?.is_charity, router]);

  if (authState === "checking") return <EcoSwapLoading />;

  if (charityBlocked) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
          <div style={{ background:"var(--card)", borderRadius:"24px", border:"1px solid var(--border)", padding:"48px 40px", maxWidth:"460px", width:"100%", textAlign:"center", boxShadow:"0 16px 48px rgba(0,0,0,.1)" }}>
            <div style={{ width:"72px", height:"72px", borderRadius:"50%", background:"#f0fdf4", border:"2px solid #bbf7d0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px", fontSize:"32px" }}>🏥</div>
            <h1 style={{ fontSize:"22px", fontWeight:900, color:"var(--text)", margin:"0 0 10px" }}>Charity accounts cannot list items</h1>
            <p style={{ fontSize:"14px", color:"var(--muted)", lineHeight:1.7, margin:"0 0 28px" }}>
              As a verified charity organisation, your account is set up to receive donations — not to swap items.<br/><br/>
              Create a <strong>donation campaign</strong> to tell the community what you need.
            </p>
            <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
              <Link href="/donations/new"
                style={{ display:"block", padding:"13px", borderRadius:"14px", background:"linear-gradient(135deg,#16a34a,#166534)", color:"white", fontSize:"14px", fontWeight:800, textDecoration:"none", boxShadow:"0 4px 14px rgba(22,163,74,.3)" }}>
                + Post a Donation Campaign
              </Link>
              <Link href="/charity/dashboard"
                style={{ display:"block", padding:"12px", borderRadius:"14px", border:"1.5px solid var(--border)", background:"var(--hover)", color:"var(--text)", fontSize:"14px", fontWeight:700, textDecoration:"none" }}>
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main style={{ minHeight:"100vh", background:"var(--bg)", display:"flex", justifyContent:"center", alignItems:"flex-start", padding:"40px 16px 60px" }}>
        <ItemForm />
      </main>
    </>
  );
}
