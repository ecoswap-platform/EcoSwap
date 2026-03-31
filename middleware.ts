import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

/**
 * REQUIRED for Supabase SSR session sync.
 *
 * When LoginAction (Server Action) calls signInWithPassword(), it stores the
 * session in HTTP-only cookies via the server Supabase client. The browser
 * client reads from those same cookies — but ONLY if they are refreshed on
 * every request. Without this middleware, the browser client sees no session
 * after a server-side login and immediately redirects back to /login.
 *
 * This middleware runs on every non-static request, calls getUser() which
 * refreshes expiring tokens, and writes updated cookies to the response.
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
