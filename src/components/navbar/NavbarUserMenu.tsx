"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useUserContext } from "@/providers/user.context";
import { useLanguage, LANGUAGE_LABELS, type Language } from "@/providers/language.context";
import { useNotificationPrefs } from "@/hooks/useNotificationPrefs";
import AvatarImage from "@/components/AvatarImage";
import Link from "next/link";
import {
  User, Plus, Package, ArrowLeftRight, Heart, Bell, MessageSquare,
  Settings, LogOut, LogIn, Sun, Moon, Globe, ChevronDown, ChevronRight,
} from "lucide-react";

/* ── Dark-mode hook ─────────────────────────────────────────────────── */
function useDarkMode() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved       = localStorage.getItem("ecoswap-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(saved ? saved === "dark" : prefersDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("ecoswap-theme", next ? "dark" : "light");
  };
  return { dark, toggle };
}

export default function NavbarUserMenu() {
  const router = useRouter();
  const { dark, toggle: toggleDark } = useDarkMode();
  const { user, profile, authState }  = useUserContext();
  const { t, language, setLanguage }  = useLanguage();
  const { enabled: notifsEnabled, toggle: toggleNotifs } = useNotificationPrefs();

  const [mounted,      setMounted]      = useState(false);
  const [menuOpen,     setMenuOpen]     = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [langOpen,     setLangOpen]     = useState(false);
  const [localProfile, setLocalProfile] = useState<{ full_name?: string; username?: string; email?: string } | null>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (authState === "out") setLocalProfile(null);
  }, [authState]);

  // Self-fetch profile fallback for logged-in users
  useEffect(() => {
    if (!mounted || authState === "out") return;
    const timer = setTimeout(async () => {
      if (profile?.full_name || profile?.username || localProfile?.full_name) return;
      try {
        // Use the user already in context — no network call, no lock, multi-tab safe
        const authUser = user;
        if (!authUser) return;
        const meta = authUser.user_metadata ?? {};
        const metaName = meta.full_name || meta.name || "";
        if (metaName) { setLocalProfile({ full_name: metaName, email: authUser.email }); return; }
        const { data } = await supabase
          .from("users").select("full_name, username").eq("id", authUser.id).single();
        if (data?.full_name || data?.username) {
          setLocalProfile({ ...data, email: authUser.email });
          try { localStorage.setItem("ecoswap-profile-v2", JSON.stringify({ ...data, email: authUser.email })); } catch {}
        } else if (authUser.email) {
          setLocalProfile({ email: authUser.email });
        }
      } catch {}
    }, 400);
    return () => clearTimeout(timer);
  }, [mounted, profile, localProfile, authState, user]);

  const handleLogout = async () => {
    setLocalProfile(null);
    setMenuOpen(false);
    await supabase.auth.signOut();
    router.push("/items");
    router.refresh();
  };

  const closeAll = () => { setMenuOpen(false); setSettingsOpen(false); setLangOpen(false); };

  // ── BEFORE MOUNT — invisible placeholder ──────────────────────────────────
  if (!mounted) {
    return <div style={{ width: "110px", height: "38px", borderRadius: "100px", background: "transparent" }} />;
  }

  // ── Determine display state ────────────────────────────────────────────────
  const isLoggedIn = authState === "in" || (authState === "checking" && (profile?.full_name || profile?.username));
  const effectiveProfile = (profile?.full_name || profile?.username) ? profile : (localProfile ?? profile);
  const emailFallback    = effectiveProfile?.email || profile?.email || user?.email || "";
  const displayName      = isLoggedIn
    ? (effectiveProfile?.full_name?.trim() || effectiveProfile?.username?.trim() || emailFallback.split("@")[0] || "User")
    : t("nav.logIn");
  const initials = isLoggedIn
    ? (displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "?")
    : "?";
  const firstName = isLoggedIn ? displayName.split(" ")[0] : t("nav.logIn");
  const email = emailFallback;

  const LANGS: { code: Language; label: string }[] = [
    { code: "en", label: LANGUAGE_LABELS.en },
    { code: "hi", label: LANGUAGE_LABELS.hi },
    { code: "mr", label: LANGUAGE_LABELS.mr },
  ];

  return (
    <>
      <div style={{ position: "relative" }}>
        {/* ── Profile pill button — same for both signed-in and signed-out ── */}
        <button
          onClick={() => { setMenuOpen(o => !o); setSettingsOpen(false); setLangOpen(false); }}
          style={{
            display: "flex", alignItems: "center", gap: "8px",
            padding: "4px 10px 4px 4px", borderRadius: "100px",
            border: "1.5px solid var(--border)", background: "var(--card)",
            cursor: "pointer", transition: "border-color .15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = "#16a34a")}
          onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--border)")}
        >
          {/* Avatar — shows profile pic if available, initials otherwise */}
          {isLoggedIn ? (
            <AvatarImage src={profile?.avatar_url} name={displayName} size={30} />
          ) : (
            <div style={{ width:"30px", height:"30px", borderRadius:"50%", background:"var(--hover,#e5e7eb)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              <User size={15} strokeWidth={2} style={{ color:"var(--muted)" }} />
            </div>
          )}
          <span style={{
            fontSize: "13px", fontWeight: 600, color: "var(--text)",
            maxWidth: "80px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {firstName}
          </span>
          <ChevronDown
            size={13} strokeWidth={2.5}
            style={{ color: "var(--muted)", flexShrink: 0, transform: menuOpen ? "rotate(180deg)" : "none", transition: "transform .2s" }}
          />
        </button>

        {/* ── Dropdown menu ── */}
        {menuOpen && (
          <>
            <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={closeAll} />
            <div style={{
              position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 50,
              width: "260px", background: "var(--card)", borderRadius: "20px",
              border: "1px solid var(--border)", boxShadow: "0 16px 48px rgba(0,0,0,.14)",
              overflow: "hidden", animation: "nbDrop .15s ease",
            }}>

              {/* ── Header ── */}
              <div style={{ padding: "14px 16px 12px", borderBottom: "1px solid var(--border)" }}>
                {isLoggedIn ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <AvatarImage src={profile?.avatar_url} name={displayName} size={42} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{
                        fontSize: "13px", fontWeight: 700, color: "var(--text)", margin: 0,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {displayName}
                        {authState === "checking" && !profile?.full_name && (
                          <span style={{
                            display: "inline-block", width: "6px", height: "6px", borderRadius: "50%",
                            background: "var(--muted)", marginLeft: "6px", verticalAlign: "middle",
                            animation: "nbDot 1s ease-in-out infinite",
                          }} />
                        )}
                      </p>
                      {email && (
                        <p style={{
                          fontSize: "11px", color: "var(--muted)", margin: "2px 0 0",
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                        }}>{email}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Guest header */
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{
                      width: "42px", height: "42px", borderRadius: "50%", flexShrink: 0,
                      background: "var(--hover,#f3f4f6)", border: "2px dashed var(--border)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <User size={20} strokeWidth={1.8} style={{ color: "var(--muted)" }} />
                    </div>
                    <div>
                      <p style={{ fontSize: "13px", fontWeight: 700, color: "var(--text)", margin: 0 }}>
                        {t("nav.logIn")}
                      </p>
                      <p style={{ fontSize: "11px", color: "var(--muted)", margin: "2px 0 0" }}>
                        Sign in to start swapping
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ padding: "6px" }}>
                {/* Menu items — only show when logged in */}
                {isLoggedIn && (
                  <>
                    {/* Charity account menu */}
                    {profile?.is_charity ? (
                      <>
                        <MenuItem href="/charity/dashboard"   icon={<Package size={15} strokeWidth={2} />}        label="My Dashboard"      onClick={closeAll} />
                        <MenuItem href="/donations/new"       icon={<Plus size={15} strokeWidth={2.5} />}          label="New Campaign"      onClick={closeAll} />
                        <MenuItem href="/messages"            icon={<MessageSquare size={15} strokeWidth={2} />}   label={t("nav.messages")} onClick={closeAll} />
                        <MenuItem href="/notifications"       icon={<Bell size={15} strokeWidth={2} />}            label={t("nav.notifications")} onClick={closeAll} />
                        <MenuItem href={`/charity/${user?.id}`} icon={<User size={15} strokeWidth={2} />}          label="Public Profile"    onClick={closeAll} />
                        <Divider />
                      </>
                    ) : (
                      <>
                        <MenuItem href="/profile"              icon={<User size={15} strokeWidth={2} />}           label={t("nav.profile")}       onClick={closeAll} />
                        <MenuItem href="/items/add"            icon={<Plus size={15} strokeWidth={2.5} />}         label={t("nav.listItem")}      onClick={closeAll} />
                        <MenuItem href="/profile?tab=listings" icon={<Package size={15} strokeWidth={2} />}        label={t("nav.myListings")}    onClick={closeAll} />
                        <MenuItem href="/profile?tab=swaps"    icon={<ArrowLeftRight size={15} strokeWidth={2} />} label={t("nav.mySwaps")}       onClick={closeAll} />
                        <MenuItem href="/wishlist"             icon={<Heart size={15} strokeWidth={2} />}          label={t("nav.wishlist")}      onClick={closeAll} />
                        <MenuItem href="/notifications"        icon={<Bell size={15} strokeWidth={2} />}           label={t("nav.notifications")} onClick={closeAll} />
                        <MenuItem href="/messages"              icon={<MessageSquare size={15} strokeWidth={2} />}  label={t("nav.messages")}      onClick={closeAll} />
                        <Divider />
                      </>
                    )}
                  </>
                )}

                {/* Settings — available to everyone */}
                <button
                  onClick={() => { setSettingsOpen(o => !o); setLangOpen(false); }}
                  style={{
                    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "9px 10px", borderRadius: "10px", border: "none",
                    background: settingsOpen ? "var(--hover,#f3f4f6)" : "transparent", cursor: "pointer",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = "var(--hover,#f3f4f6)")}
                  onMouseLeave={e => (e.currentTarget.style.background = settingsOpen ? "var(--hover,#f3f4f6)" : "transparent")}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ color: "var(--muted)", display: "flex", alignItems: "center" }}>
                      <Settings size={15} strokeWidth={2} />
                    </span>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)" }}>{t("settings.title")}</span>
                  </div>
                  <ChevronRight
                    size={13} strokeWidth={2.5}
                    style={{ color: "var(--muted)", transform: settingsOpen ? "rotate(90deg)" : "none", transition: "transform .2s" }}
                  />
                </button>

                {settingsOpen && (
                  <div style={{
                    margin: "4px 0", padding: "12px", background: "var(--hover,#f9fafb)",
                    borderRadius: "12px", display: "flex", flexDirection: "column", gap: "10px",
                  }}>
                    {/* Dark / Light */}
                    <SettingRow
                      icon={dark ? <Sun size={14} strokeWidth={2} /> : <Moon size={14} strokeWidth={2} />}
                      label={dark ? t("settings.lightMode") : t("settings.darkMode")}
                      desc={dark ? t("settings.switchToLight") : t("settings.switchToDark")}
                    >
                      <Toggle checked={dark} onChange={toggleDark} />
                    </SettingRow>

                    {/* Notifications — only for logged-in users */}
                    {isLoggedIn && (
                      <SettingRow
                        icon={<Bell size={14} strokeWidth={2} />}
                        label={t("settings.notifications")}
                        desc={notifsEnabled ? t("settings.swapAlerts") : "Paused — tap to resume"}
                      >
                        <Toggle checked={notifsEnabled} onChange={toggleNotifs} />
                      </SettingRow>
                    )}

                    {/* Language */}
                    <div>
                      <button
                        onClick={() => setLangOpen(o => !o)}
                        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 0", background: "none", border: "none", cursor: "pointer" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ color: "var(--muted)", display: "flex", alignItems: "center" }}>
                            <Globe size={14} strokeWidth={2} />
                          </span>
                          <div>
                            <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text)", margin: 0 }}>{t("settings.language")}</p>
                            <p style={{ fontSize: "10px", color: "var(--muted)", margin: "1px 0 0" }}>{LANGUAGE_LABELS[language]}</p>
                          </div>
                        </div>
                        <ChevronRight size={12} strokeWidth={2.5} style={{ color: "var(--muted)", transform: langOpen ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
                      </button>

                      {langOpen && (
                        <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "3px", padding: "6px", background: "var(--card)", borderRadius: "10px", border: "1px solid var(--border)" }}>
                          {LANGS.map(({ code, label }) => (
                            <button key={code} onClick={() => { setLanguage(code); setLangOpen(false); }}
                              style={{
                                width: "100%", textAlign: "left", padding: "7px 10px", borderRadius: "8px",
                                border: "none", cursor: "pointer", fontSize: "12px",
                                fontWeight: language === code ? 800 : 500,
                                color: language === code ? "var(--brand)" : "var(--text)",
                                background: language === code ? "var(--brand-bg,#f0fdf4)" : "transparent",
                                display: "flex", alignItems: "center", justifyContent: "space-between",
                              }}>
                              {label}
                              {language === code && <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--brand)", display: "inline-block" }} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <Divider />

                {/* ── Bottom action: Sign In (guest) or Sign Out (logged in) ── */}
                {isLoggedIn ? (
                  <button
                    onClick={handleLogout}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: "10px",
                      padding: "9px 10px", borderRadius: "10px", border: "none",
                      background: "transparent", cursor: "pointer",
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = "#fff1f2")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <LogOut size={15} strokeWidth={2} style={{ color: "#dc2626" }} />
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "#dc2626" }}>{t("nav.signOut")}</span>
                  </button>
                ) : (
                  <Link href="/login" onClick={closeAll}
                    style={{
                      display: "flex", alignItems: "center", gap: "10px",
                      padding: "9px 10px", borderRadius: "10px",
                      fontSize: "13px", fontWeight: 700, color: "white", textDecoration: "none",
                      background: "linear-gradient(135deg,#16a34a,#166534)",
                      margin: "2px 0",
                    }}
                    onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.9")}
                    onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")}
                  >
                    <LogIn size={15} strokeWidth={2} />
                    <span>{t("nav.signIn")}</span>
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes nbDrop { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes nbDot  { 0%,100%{opacity:.3} 50%{opacity:1} }
      `}</style>
    </>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────── */

function MenuItem({ href, icon, label, onClick }: { href: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", fontSize: "13px", fontWeight: 600, color: "var(--text)", textDecoration: "none" }}
      onMouseEnter={e => (e.currentTarget.style.background = "var(--hover,#f3f4f6)")}
      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
      <span style={{ color: "var(--muted)", display: "flex", alignItems: "center" }}>{icon}</span>
      {label}
    </Link>
  );
}

function Divider() {
  return <div style={{ height: "1px", background: "var(--border)", margin: "4px 0" }} />;
}

function SettingRow({ icon, label, desc, children }: { icon: React.ReactNode; label: string; desc: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <span style={{ color: "var(--muted)", display: "flex", alignItems: "center" }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: "12px", fontWeight: 700, color: "var(--text)", margin: 0 }}>{label}</p>
        <p style={{ fontSize: "10px", color: "var(--muted)", margin: "1px 0 0" }}>{desc}</p>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange}
      style={{ width: "38px", height: "22px", borderRadius: "100px", border: "none", background: checked ? "#16a34a" : "#d1d5db", cursor: "pointer", position: "relative", transition: "background .2s", flexShrink: 0, padding: 0 }}>
      <div style={{ width: "16px", height: "16px", borderRadius: "50%", background: "white", position: "absolute", top: "3px", left: checked ? "19px" : "3px", transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.2)" }} />
    </button>
  );
}
