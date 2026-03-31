import { createBrowserClient } from "@supabase/ssr";

type SupabaseBrowserClient = ReturnType<typeof createBrowserClient>;

function fetchWithTimeout(ms = 12000): typeof fetch {
  return async (input, init) => {
    if (init?.signal) return fetch(input, init);
    const ctrl = new AbortController();
    const id   = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(input, { ...init, signal: ctrl.signal });
      clearTimeout(id);
      return res;
    } catch (err: any) {
      clearTimeout(id);
      if (err?.name === "AbortError") {
        return new Response(JSON.stringify({ error: "Request timed out." }), {
          status: 408, headers: { "Content-Type": "application/json" },
        });
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return new Response(JSON.stringify({ error: "You are offline." }), {
          status: 503, headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Failed to connect to server." }), {
        status: 503, headers: { "Content-Type": "application/json" },
      });
    }
  };
}

/**
 * WHY NO SINGLETON:
 * A cached singleton holds its auth state from creation time (no session).
 * After a server-side login sets cookies, the old singleton still returns null
 * from getSession() → authState="out" → page redirects to /login → loop.
 *
 * createBrowserClient is safe to call multiple times — all instances share
 * the same underlying cookie storage. middleware.ts keeps cookies fresh.
 */
export function createClient(): SupabaseBrowserClient {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { global: { fetch: fetchWithTimeout(12000) } }
  );
}

export const supabase = createClient();
