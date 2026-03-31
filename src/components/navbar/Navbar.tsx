"use client";
import React from "react";
import Link from "next/link";
import { useLanguage } from "@/providers/language.context";
import NavbarUserMenu from "@/components/navbar/NavbarUserMenu";
import NotificationBell from "@/components/notification/NotificationBell";
import Logo from "@/components/navbar/Logo";
import { useUserContext } from "@/providers/user.context";
import { Sparkles, Heart, HandHelping, Plus } from "lucide-react";

interface NavbarProps {
    centerContent?: React.ReactNode;
}

export default function Navbar({ centerContent }: NavbarProps) {
    const { t } = useLanguage();
    const { profile } = useUserContext();
    // *** HYDRATION FIX: defer isCharity until after mount ***
    // Server has no profile (localStorage unreadable) so it always renders <Link>.
    // If we compute isCharity on server too, the server renders <Link> but client
    // renders <button>, causing a React hydration mismatch error.
    // By only setting isCharity=true AFTER mount (client-only), both server and
    // client start with the same <Link> output, then client updates after hydration.
    const [mounted, setMounted] = React.useState(false);
    const [showCharityBlock, setShowCharityBlock] = React.useState(false);
    React.useEffect(() => {
        setMounted(true);
    }, []);
    const isCharity =
        mounted && (profile?.role === "charity" || profile?.is_charity);
    return (
        <>
            <style>{`
        .nb-root {
          position: sticky; top: 0; z-index: 100;
          background: var(--card);
          border-bottom: 1px solid var(--border);
          box-shadow: 0 1px 8px var(--shadow);
        }
        .nb-inner {
          max-width: 1400px; margin: 0 auto;
          padding: 0 16px; height: 60px;
          display: flex; align-items: center; gap: 12px;
        }
        .nb-center { width:580px; flex-shrink:0; margin-left:auto; margin-right:12px; }
        /* Hide navbar search on mobile AND tablet — the below-navbar search bar
           handles ≤1023px. This matches the exact breakpoint where ip-mobile-search
           disappears, so there is never two search bars visible at once. */
        @media (max-width: 1023px) { .nb-center { display:none; } }
        @media (max-width: 1200px) and (min-width: 1024px) { .nb-center { width:380px; } }
        @media (max-width: 1100px) and (min-width: 1024px) { .nb-center { width:280px; } }

        .nb-right { display:flex; align-items:center; gap:8px; flex-shrink:0; margin-left:auto; }

        .nb-list-btn {
          display:flex; align-items:center; gap:6px;
          padding:8px 16px; border-radius:100px;
          background:var(--brand); color:white;
          font-size:13px; font-weight:700;
          text-decoration:none; border:none; cursor:pointer;
          transition:opacity .15s; white-space:nowrap;
        }
        .nb-list-btn:hover { opacity:.88; }
        .nb-list-label {}
        @media (max-width: 479px) { .nb-list-label { display:none; } }

        .nb-icon-btn {
          width:36px; height:36px; border-radius:12px;
          border:1.5px solid var(--border); background:var(--card);
          display:flex; align-items:center; justify-content:center;
          cursor:pointer; text-decoration:none;
          transition:border-color .15s; flex-shrink:0;
          color: var(--muted);
        }
        .nb-icon-btn:hover { border-color:var(--brand); color:var(--brand); }

        @media (max-width: 399px) { .nb-wishlist { display:none; } }
      `}</style>

            <nav className="nb-root">
                <div className="nb-inner">
                    <Logo />

                    {centerContent && (
                        <div className="nb-center">{centerContent}</div>
                    )}

                    <div className="nb-right">
                        <NotificationBell />
                        <Link
                            href="/needs/post"
                            className="nb-icon-btn"
                            title="Post a Need"
                        >
                            <Sparkles size={16} strokeWidth={2} />
                        </Link>
                        <Link
                            href="/wishlist"
                            className="nb-icon-btn nb-wishlist"
                            title="Wishlist"
                        >
                            <Heart size={16} strokeWidth={2} />
                        </Link>
                        <Link
                            href="/donations"
                            className="nb-icon-btn"
                            title="Donation Campaigns"
                        >
                            <HandHelping size={16} strokeWidth={2} />
                        </Link>
                        {isCharity ? (
                            <>
                                <button
                                    onClick={() => setShowCharityBlock(true)}
                                    className="nb-list-btn"
                                    style={{
                                        border: "none",
                                        cursor: "pointer",
                                    }}
                                >
                                    <Plus size={15} strokeWidth={2.5} />
                                    <span className="nb-list-label">
                                        New Campaign
                                    </span>
                                </button>
                                {showCharityBlock && (
                                    <div
                                        style={{
                                            position: "fixed",
                                            inset: 0,
                                            zIndex: 9999,
                                            background: "rgba(0,0,0,.6)",
                                            backdropFilter: "blur(6px)",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            padding: "20px",
                                        }}
                                        onClick={() =>
                                            setShowCharityBlock(false)
                                        }
                                    >
                                        <div
                                            style={{
                                                background: "var(--card)",
                                                borderRadius: "20px",
                                                border: "1px solid var(--border)",
                                                padding: "28px 24px",
                                                maxWidth: "380px",
                                                width: "100%",
                                                boxShadow:
                                                    "0 20px 60px rgba(0,0,0,.25)",
                                                textAlign: "center",
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div
                                                style={{
                                                    width: "52px",
                                                    height: "52px",
                                                    borderRadius: "50%",
                                                    background: "#f0fdf4",
                                                    border: "2px solid #bbf7d0",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    margin: "0 auto 16px",
                                                    fontSize: "22px",
                                                }}
                                            >
                                                🏥
                                            </div>
                                            <h3
                                                style={{
                                                    fontSize: "17px",
                                                    fontWeight: 900,
                                                    color: "var(--text)",
                                                    margin: "0 0 8px",
                                                }}
                                            >
                                                Charity Account
                                            </h3>
                                            <p
                                                style={{
                                                    fontSize: "13px",
                                                    color: "var(--muted)",
                                                    lineHeight: 1.7,
                                                    margin: "0 0 20px",
                                                }}
                                            >
                                                As a charity organisation, you
                                                cannot list items or request
                                                swaps.
                                                <br />
                                                You can only post{" "}
                                                <strong>
                                                    donation campaigns
                                                </strong>{" "}
                                                to receive donations from the
                                                community.
                                            </p>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: "10px",
                                                    justifyContent: "center",
                                                }}
                                            >
                                                <Link
                                                    href="/donations/new"
                                                    style={{
                                                        padding: "11px 20px",
                                                        borderRadius: "12px",
                                                        background:
                                                            "linear-gradient(135deg,#16a34a,#166534)",
                                                        color: "white",
                                                        fontSize: "13px",
                                                        fontWeight: 800,
                                                        textDecoration: "none",
                                                    }}
                                                    onClick={() =>
                                                        setShowCharityBlock(
                                                            false,
                                                        )
                                                    }
                                                >
                                                    + New Donation Campaign
                                                </Link>
                                                <button
                                                    onClick={() =>
                                                        setShowCharityBlock(
                                                            false,
                                                        )
                                                    }
                                                    style={{
                                                        padding: "11px 18px",
                                                        borderRadius: "12px",
                                                        border: "1.5px solid var(--border)",
                                                        background:
                                                            "var(--hover)",
                                                        color: "var(--text)",
                                                        fontSize: "13px",
                                                        fontWeight: 700,
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <Link href="/items/add" className="nb-list-btn">
                                <Plus size={15} strokeWidth={2.5} />
                                <span className="nb-list-label">
                                    {t("nav2.listItemBtn")}
                                </span>
                            </Link>
                        )}
                        {/* NavbarUserMenu handles both logged-in and logged-out states */}
                        <NavbarUserMenu />
                    </div>
                </div>
            </nav>
        </>
    );
}
