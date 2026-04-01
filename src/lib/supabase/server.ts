import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseURL    = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

if (!supabaseURL || !supabaseAnonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  );
}

/**
 * Wraps the global fetch with an AbortController timeout.
 * Without this, a paused/unreachable Supabase project causes Node to retry
 * DNS resolution 8–10 times over 4–5 seconds, flooding the console.
 * With a 3 s timeout each attempt fails fast and cleanly.
 */
function fetchWithTimeout(timeoutMs = 15000): typeof fetch {
  return (input, init) => {
    const ctrl = new AbortController();
    const id   = setTimeout(() => ctrl.abort(), timeoutMs);
    return fetch(input, { ...init, signal: ctrl.signal }).finally(() =>
      clearTimeout(id)
    );
  };
}

/**
 * Cookie-based Supabase client.
 * ✅ Use in: Server Components, Server Actions, Route Handlers
 * ✅ Reads session from cookies — getUser() returns the logged-in user
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseURL, supabaseAnonKey, {
    global: { fetch: fetchWithTimeout(15000) },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component — middleware handles session refresh.
        }
      },
    },
  });
}