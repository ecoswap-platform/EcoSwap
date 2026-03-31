import { createClient } from "./client";
import type { User } from "@supabase/auth-js";

/**
 * Multi-tab–safe user resolver.
 *
 * WHY THIS EXISTS
 * ───────────────
 * supabase.auth.getUser() is the correct way to get a server-validated user with
 * all fields (email, user_metadata, etc.).  However it acquires a global browser
 * lock (navigator.locks / localStorage mutex) to coordinate token refresh across
 * tabs.  When 2+ tabs are open simultaneously, one tab can hold the lock while
 * refreshing, causing all other tabs' getUser() calls to wait indefinitely
 * → the page's setLoading(false) is never reached → infinite spinner.
 *
 * SOLUTION
 * ────────
 * Race getUser() against a 6-second timeout.
 *
 * • Single tab / lock free  → getUser() resolves fast with full server-validated
 *   data (email, metadata, is_anonymous, etc.).  Works exactly as before.
 *
 * • Multi-tab lock contention → timeout fires first → we fall back to
 *   getSession() which reads the JWT directly from localStorage/cookies with
 *   zero network calls and zero locks.  The returned user has the id needed to
 *   load page data; the token is still valid for RLS-protected queries.
 *
 * NOTE: getSession() is NOT used as the primary path because the JWT payload
 * can omit fields like email for certain OAuth/magic-link providers.  Using
 * getUser() as the primary path guarantees a complete user object.
 */
export async function getAuthUser(): Promise<User | null> {
  const supabase = createClient();

  try {
    const result = await Promise.race([
      supabase.auth.getUser(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("auth-lock-timeout")), 6000)
      ),
    ]);

    return (result as Awaited<ReturnType<typeof supabase.auth.getUser>>).data.user;
  } catch (err: any) {
    if (err?.message === "auth-lock-timeout") {
      // Another tab holds the refresh lock — fall back to local session read.
      // This is intentionally the fallback, not the primary path.
      const { data: { session } } = await supabase.auth.getSession();
      return session?.user ?? null;
    }
    // Any other error (network, parsing, etc.) — treat as logged out.
    return null;
  }
}
