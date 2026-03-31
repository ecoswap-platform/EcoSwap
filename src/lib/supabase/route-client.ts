import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";

const URL_  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_ = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/**
 * Wraps fetch with an AbortController so a paused / unreachable Supabase
 * project fails in ~timeoutMs instead of letting Node retry DNS for 5 s.
 * Also suppresses the noisy "fetch failed / ENOTFOUND" console floods.
 */
export function fetchWithTimeout(ms = 3000): typeof fetch {
  return (input, init) => {
    const ctrl = new AbortController();
    const id   = setTimeout(() => ctrl.abort(), ms);
    return fetch(input, { ...init, signal: ctrl.signal }).finally(() =>
      clearTimeout(id)
    );
  };
}

/**
 * Detects whether an error is a network / connection failure
 * (DNS not found, timeout, project paused) vs. a real application error.
 */
export function isConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as any;
  return (
    e?.name  === "AbortError"          ||
    e?.code  === "ENOTFOUND"           ||
    e?.cause?.code === "ENOTFOUND"     ||
    String(e?.message ?? "").includes("fetch failed") ||
    String(e?.message ?? "").includes("ENOTFOUND")
  );
}

/**
 * Cookie-aware Supabase client for Next.js Route Handlers.
 * Uses a 3 s fetch timeout so DNS failures bail out fast.
 *
 * Usage:
 *   import { createRouteClient } from "@/lib/supabase/route-client";
 *   const supabase = createRouteClient(request);
 */
export function createRouteClient(request: NextRequest) {
  return createServerClient(URL_, ANON_, {
    global: { fetch: fetchWithTimeout(3000) },
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll() { /* route handlers are stateless */ },
    },
  });
}