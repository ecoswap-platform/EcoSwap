"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { User as AuthUser, Session as AuthSession } from "@supabase/auth-js";

export interface UserProfile {
  full_name?:      string;
  username?:       string;
  avatar_url?:     string;
  email?:          string;
  location?:       string;
  role?:           string;
  is_charity?:     boolean;
  charity_status?: "PENDING" | "ACTIVE" | "REJECTED" | "FROZEN";
  charity_id?:     string;
  charity_name?:   string;
  charity_active?: boolean;
}

interface AuthContextType {
  user:      AuthUser | null;
  session:   AuthSession | null;
  profile:   UserProfile | null;
  authState: "checking" | "in" | "out";
}

export const UserContext = createContext<AuthContextType>({
  user: null, session: null, profile: null, authState: "checking",
});
export const useUserContext = () => useContext(UserContext);

const PROFILE_KEY = "ecoswap-profile-v2";

function readCache(): UserProfile | null {
  try { const r = localStorage.getItem(PROFILE_KEY); return r ? JSON.parse(r) : null; }
  catch { return null; }
}
function writeCache(p: UserProfile | null) {
  try { if (p) localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); else localStorage.removeItem(PROFILE_KEY); }
  catch {}
}
function initProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  const cached = readCache();
  return cached?.full_name ? cached : null;
}

// Paths a charity account is allowed on without being redirected to dashboard
const CHARITY_ALLOWED_PATHS = [
  "/charity", "/donations", "/messages", "/notifications",
  "/login", "/signup", "/about", "/contact", "/privacy",
  "/terms", "/safety", "/how-it-works", "/search", "/users",
  "/items",  // allow browsing items (just not listing/swapping)
];

export function UserProvider({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();

  const [authState, setAuthState] = useState<"checking" | "in" | "out">("checking");
  const [profile,   setProfile]   = useState<UserProfile | null>(initProfile);
  const [user,      setUser]      = useState<AuthUser | null>(null);
  const [session,   setSession]   = useState<AuthSession | null>(null);

  useEffect(() => {
    const loadProfile = async (userId: string, email?: string) => {
      if (!readCache()?.full_name && email) {
        setProfile(p => p?.full_name ? p : { ...(p ?? {}), email });
      }
      try {
        const { data } = await supabase
          .from("users")
          .select("full_name, username, avatar_url, location, role")
          .eq("id", userId)
          .single();

        if (data) {
          const fresh: UserProfile = { ...data, email };

          if (data.role === "charity" && email) {
            try {
              const res = await fetch("/api/charity/status");
              if (res.ok) {
                const info = await res.json();
                if (info.isCharity) {
                  fresh.is_charity      = true;
                  fresh.charity_status  = info.status;
                  fresh.charity_id      = info.charityId;
                  fresh.charity_name    = info.charityName;
                  fresh.charity_active  = info.isActive;
                }
              }
            } catch {}

            // Charity redirect guard — if they land on a non-charity page
            const allowed = CHARITY_ALLOWED_PATHS.some(p => pathname?.startsWith(p));
            if (!allowed) {
              const st  = fresh.charity_status;
              const act = fresh.charity_active;
              if (st === "ACTIVE" && act) {
                router.replace("/charity/dashboard");
              } else if (st === "FROZEN" || (st === "ACTIVE" && !act)) {
                router.replace("/charity/pending?reason=frozen");
              } else {
                router.replace("/charity/pending");
              }
              return;
            }
          }

          setProfile(fresh);
          writeCache(fresh);
        }
      } catch {}
    };

    const applySession = (session: AuthSession | null) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setAuthState("in");
        const meta     = session.user.user_metadata ?? {};
        const metaName = meta.full_name || meta.name || "";
        if (metaName && !readCache()?.full_name) {
          const q: UserProfile = { full_name: metaName, email: session.user.email };
          setProfile(p => (p?.full_name ? p : q));
          writeCache(q);
        }
        loadProfile(session.user.id, session.user.email);
      } else {
        setAuthState("out");
        setProfile(null);
        writeCache(null);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        supabase.auth.getSession().then(({ data: { session } }) => applySession(session));
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <UserContext.Provider value={{ user, session, profile, authState }}>
      {children}
    </UserContext.Provider>
  );
}
