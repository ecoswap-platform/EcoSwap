import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Admin Supabase client — uses SERVICE_ROLE_KEY.
 * ONLY import this in server-side code (Route Handlers, Server Components).
 * NEVER import in client components.
 * Validation moved INSIDE the function so module import never throws.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables."
    );
  }
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
